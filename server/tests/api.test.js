// End-to-end API tests. Start the server first (npm run dev), then: npm test
// Uses Node's built-in test runner, no extra libraries.
require('dotenv').config({ quiet: true });
const { test } = require('node:test');
const assert = require('node:assert');

const BASE = process.env.TEST_API_URL || 'http://localhost:5000/api';
const unique = Date.now();

// Small helper: call the API and return { status, body }
async function call(method, path, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, { method, headers, body: form || (body && JSON.stringify(body)) });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, body: json };
}

function signupForm(name, email) {
  const f = new FormData();
  f.append('name', name);
  f.append('email', email);
  f.append('phone', '9876543210');
  f.append('password', 'password123');
  return f;
}

const state = {};

test('1. sign-up validation rejects bad input', async () => {
  const f = new FormData();
  f.append('name', ''); f.append('email', 'not-an-email'); f.append('phone', '12'); f.append('password', 'short');
  const r = await call('POST', '/auth/register', { form: f });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.name && r.body.errors.email && r.body.errors.phone && r.body.errors.password);
});

test('2. two organizations can sign up; duplicate email rejected', async () => {
  const a = await call('POST', '/auth/register', { form: signupForm('Org A', `a${unique}@test.com`) });
  const b = await call('POST', '/auth/register', { form: signupForm('Org B', `b${unique}@test.com`) });
  assert.equal(a.status, 201);
  assert.equal(b.status, 201);
  assert.equal(a.body.org.passwordHash, undefined, 'password hash must never be sent');
  state.tokenA = a.body.token;
  state.tokenB = b.body.token;
  state.orgA = a.body.org;

  const dup = await call('POST', '/auth/register', { form: signupForm('Copy', `a${unique}@test.com`) });
  assert.equal(dup.status, 400);
});

test('3. login: wrong password fails, right password works', async () => {
  const bad = await call('POST', '/auth/login', { body: { email: `a${unique}@test.com`, password: 'wrongpass' } });
  assert.equal(bad.status, 401);
  const ok = await call('POST', '/auth/login', { body: { email: `a${unique}@test.com`, password: 'password123' } });
  assert.equal(ok.status, 200);
});

test('4. protected routes need a token', async () => {
  assert.equal((await call('GET', '/events')).status, 401);
  assert.equal((await call('GET', '/events', { token: 'garbage' })).status, 401);
});

test('5. event validation and creation with readable slug', async () => {
  const bad = await call('POST', '/events', { token: state.tokenA, body: { name: '', startTime: '18:00', endTime: '10:00', mode: 'offline' } });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.errors.name && bad.body.errors.date && bad.body.errors.endTime && bad.body.errors.venue);

  const ok = await call('POST', '/events', {
    token: state.tokenA,
    body: { name: `TechFest ${unique}`, date: '2030-02-10', startTime: '10:00', endTime: '17:00', mode: 'offline', venue: 'Pune' },
  });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.event.slug, `techfest-${unique}`);
  assert.equal(ok.body.event.formFields.length, 3);
  assert.ok(ok.body.event.landing.sections.length >= 6);
  state.event = ok.body.event;
});

test('6. another organization CANNOT see or change the event', async () => {
  const id = state.event._id;
  assert.equal((await call('GET', `/events/${id}`, { token: state.tokenB })).status, 404);
  assert.equal((await call('PUT', `/events/${id}`, { token: state.tokenB, body: { name: 'hacked' } })).status, 404);
  assert.equal((await call('DELETE', `/events/${id}`, { token: state.tokenB })).status, 404);
  assert.equal((await call('GET', `/events/${id}/registrations`, { token: state.tokenB })).status, 404);
  assert.equal((await call('POST', `/events/${id}/tickets`, { token: state.tokenB, body: { name: 'x', quantity: 5 } })).status, 404);
  const listB = await call('GET', '/events', { token: state.tokenB });
  assert.equal(listB.body.events.length, 0);
});

test('7. landing page builder saves sections, order and theme', async () => {
  const sections = [...state.event.landing.sections].reverse();
  sections.push({ id: 'sp1', type: 'sponsors', title: 'Sponsors', data: { items: [{ name: 'Acme' }] } });
  const r = await call('PUT', `/events/${state.event._id}/landing`, {
    token: state.tokenA,
    body: { template: 'modern', heading: 'Hello', highlights: ['Free food'], theme: { primary: '#ff0000', background: '#ffffff', text: '#000000', font: 'Poppins' }, sections },
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.event.landing.template, 'modern');
  assert.equal(r.body.event.landing.sections[0].type, 'contact'); // reversed order kept
  const badColor = await call('PUT', `/events/${state.event._id}/landing`, { token: state.tokenA, body: { sections, theme: { primary: 'red' } } });
  assert.equal(badColor.status, 400);
});

test('8. form builder: rules are enforced', async () => {
  const id = state.event._id;
  const noEmail = await call('PUT', `/events/${id}/form`, { token: state.tokenA, body: { formFields: [{ key: 'name', label: 'Name', type: 'text' }] } });
  assert.equal(noEmail.status, 400);
  const noOptions = await call('PUT', `/events/${id}/form`, {
    token: state.tokenA,
    body: { formFields: [...state.event.formFields, { key: 'g', label: 'Gender', type: 'radio', options: [] }] },
  });
  assert.equal(noOptions.status, 400);

  const fields = [
    ...state.event.formFields,
    { key: 'gender', label: 'Gender', type: 'radio', options: ['Male', 'Female'], required: true },
    { key: 'age', label: 'Age', type: 'number', min: 16, max: 60 },
    { key: 'skills', label: 'Skills', type: 'checkbox', options: ['JS', 'Python'] },
  ];
  const ok = await call('PUT', `/events/${id}/form`, { token: state.tokenA, body: { formFields: fields } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.event.formFields.length, 6);
});

test('9. cannot publish without tickets; tickets validation', async () => {
  const id = state.event._id;
  const pub = await call('PATCH', `/events/${id}/status`, { token: state.tokenA, body: { action: 'publish' } });
  assert.equal(pub.status, 400);

  assert.equal((await call('POST', `/events/${id}/tickets`, { token: state.tokenA, body: { name: '', quantity: 0 } })).status, 400);
  const t1 = await call('POST', `/events/${id}/tickets`, { token: state.tokenA, body: { name: 'General', quantity: 2 } });
  const t2 = await call('POST', `/events/${id}/tickets`, { token: state.tokenA, body: { name: 'VIP', quantity: 5 } });
  assert.equal(t1.status, 201);
  state.general = t1.body.ticket;
  state.vip = t2.body.ticket;
});

test('10. unpublished event is not public', async () => {
  assert.equal((await call('GET', `/public/events/${state.event.slug}`)).status, 404);
});

test('11. publish -> public page works without login', async () => {
  const pub = await call('PATCH', `/events/${state.event._id}/status`, { token: state.tokenA, body: { action: 'publish' } });
  assert.equal(pub.status, 200);
  const r = await call('GET', `/public/events/${state.event.slug}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.status.open, true);
  assert.equal(r.body.status.seatsLeft, 7);
});

const goodAnswers = (n) => ({ name: `Person ${n}`, email: `p${n}${unique}@test.com`, phone: '9123456789', gender: 'Male', age: 25 });

test('12. registration form is validated on the server', async () => {
  const slug = state.event.slug;
  const r = await call('POST', `/public/events/${slug}/register`, {
    body: { ticketId: state.general._id, answers: { name: '', email: 'bad', phone: '1', gender: 'Robot', age: 5, skills: ['Cobol'] } },
  });
  assert.equal(r.status, 400);
  const e = r.body.errors;
  assert.ok(e.name && e.email && e.phone && e.gender && e.age && e.skills, JSON.stringify(e));
});

test('13. successful registration -> ID, ticket, confirmation data', async () => {
  const r = await call('POST', `/public/events/${state.event.slug}/register`, { body: { ticketId: state.general._id, answers: goodAnswers(1) } });
  assert.equal(r.status, 201);
  assert.match(r.body.registrationId, /^EVT-[0-9A-F]{8}$/);
  const t = await call('GET', `/public/tickets/${r.body.registrationId}`);
  assert.equal(t.status, 200);
  assert.equal(t.body.registration.ticketName, 'General');
});

test('14. same email cannot register twice', async () => {
  const r = await call('POST', `/public/events/${state.event.slug}/register`, { body: { ticketId: state.vip._id, answers: goodAnswers(1) } });
  assert.equal(r.status, 400);
});

test('15. ticket sells out and cannot be overbooked (parallel requests)', async () => {
  const slug = state.event.slug;
  // General has 2 seats, 1 taken. Send 5 requests at the same time: only 1 may succeed.
  const results = await Promise.all([2, 3, 4, 5, 6].map((n) =>
    call('POST', `/public/events/${slug}/register`, { body: { ticketId: state.general._id, answers: goodAnswers(n) } })));
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  const pub = await call('GET', `/public/events/${slug}`);
  assert.equal(pub.body.tickets.find((t) => t.name === 'General').seatsLeft, 0);
});

test('16. event-wide max registrations limit', async () => {
  const id = state.event._id;
  const tooLow = await call('PUT', `/events/${id}/settings`, { token: state.tokenA, body: { maxRegistrations: 1 } });
  assert.equal(tooLow.status, 400); // already 2 registered
  await call('PUT', `/events/${id}/settings`, { token: state.tokenA, body: { maxRegistrations: 3 } });
  const ok = await call('POST', `/public/events/${state.event.slug}/register`, { body: { ticketId: state.vip._id, answers: goodAnswers(10) } });
  assert.equal(ok.status, 201);
  const full = await call('POST', `/public/events/${state.event.slug}/register`, { body: { ticketId: state.vip._id, answers: goodAnswers(11) } });
  assert.equal(full.status, 400); // VIP still has seats, but event max (3) reached
  await call('PUT', `/events/${id}/settings`, { token: state.tokenA, body: { maxRegistrations: 0 } });
});

test('17. registration end date in the past stops registrations', async () => {
  const id = state.event._id;
  await call('PUT', `/events/${id}/settings`, { token: state.tokenA, body: { registrationEnd: '2020-01-01T00:00:00Z' } });
  const r = await call('POST', `/public/events/${state.event.slug}/register`, { body: { ticketId: state.vip._id, answers: goodAnswers(20) } });
  assert.equal(r.status, 400);
  assert.match(r.body.message, /ended/);
  await call('PUT', `/events/${id}/settings`, { token: state.tokenA, body: { registrationEnd: null } });
});

test('18. close / reopen registrations', async () => {
  const id = state.event._id;
  await call('PATCH', `/events/${id}/status`, { token: state.tokenA, body: { action: 'close' } });
  const closed = await call('POST', `/public/events/${state.event.slug}/register`, { body: { ticketId: state.vip._id, answers: goodAnswers(30) } });
  assert.equal(closed.status, 400);
  await call('PATCH', `/events/${id}/status`, { token: state.tokenA, body: { action: 'open' } });
});

test('19. booked ticket cannot be deleted or reduced below sold', async () => {
  const id = state.event._id;
  assert.equal((await call('DELETE', `/events/${id}/tickets/${state.general._id}`, { token: state.tokenA })).status, 400);
  assert.equal((await call('PUT', `/events/${id}/tickets/${state.general._id}`, { token: state.tokenA, body: { name: 'General', quantity: 1 } })).status, 400);
});

test('20. participants: list, search, filter, details, stats, CSV', async () => {
  const id = state.event._id;
  const all = await call('GET', `/events/${id}/registrations`, { token: state.tokenA });
  assert.equal(all.body.registrations.length, 3);
  const search = await call('GET', `/events/${id}/registrations?search=Person 1`, { token: state.tokenA });
  assert.equal(search.body.registrations.length, 2); // "Person 1" and "Person 10"
  const vipOnly = await call('GET', `/events/${id}/registrations?ticket=${state.vip._id}`, { token: state.tokenA });
  assert.equal(vipOnly.body.registrations.length, 1);
  const future = await call('GET', `/events/${id}/registrations?from=2099-01-01`, { token: state.tokenA });
  assert.equal(future.body.registrations.length, 0);

  const one = await call('GET', `/events/${id}/registrations/${all.body.registrations[0]._id}`, { token: state.tokenA });
  assert.equal(one.status, 200);
  assert.ok(one.body.registration.answers.gender);

  const stats = await call('GET', `/events/${id}/registrations/stats`, { token: state.tokenA });
  assert.equal(stats.body.total, 3);
  assert.equal(stats.body.seatsRemaining, 4);

  const csv = await call('GET', `/events/${id}/registrations/export`, { token: state.tokenA });
  assert.equal(csv.status, 200);
  assert.match(csv.body, /^"Registration ID","Ticket","Registered At","Full Name"/);
  assert.equal(csv.body.trim().split('\n').length, 4);
});

test('21. dashboard numbers', async () => {
  const r = await call('GET', '/dashboard', { token: state.tokenA });
  assert.deepEqual(r.body.stats, { totalEvents: 1, activeEvents: 1, totalRegistrations: 3 });
  assert.equal(r.body.recentRegistrations.length, 3);
});

test('22. admin: login, overview, take down event, deactivate org', async () => {
  const bad = await call('POST', '/admin/login', { body: { email: process.env.ADMIN_EMAIL, password: 'nope' } });
  assert.equal(bad.status, 401);
  assert.equal((await call('GET', '/admin/overview', { token: state.tokenA })).status, 403); // org token is not admin

  const login = await call('POST', '/admin/login', { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
  assert.equal(login.status, 200);
  const admin = login.body.token;
  assert.equal((await call('GET', '/events', { token: admin })).status, 403); // admin token is not an org

  const overview = await call('GET', '/admin/overview', { token: admin });
  assert.ok(overview.body.stats.registrations >= 3);

  await call('PATCH', `/admin/events/${state.event._id}`, { token: admin, body: { takenDown: true } });
  assert.equal((await call('GET', `/public/events/${state.event.slug}`)).status, 404);
  await call('PATCH', `/admin/events/${state.event._id}`, { token: admin, body: { takenDown: false } });

  await call('PATCH', `/admin/organizations/${state.orgA._id}`, { token: admin, body: { isActive: false } });
  assert.equal((await call('GET', '/events', { token: state.tokenA })).status, 403);
  const login2 = await call('POST', '/auth/login', { body: { email: `a${unique}@test.com`, password: 'password123' } });
  assert.equal(login2.status, 403);
  await call('PATCH', `/admin/organizations/${state.orgA._id}`, { token: admin, body: { isActive: true } });
});

test('23. cancel and delete event', async () => {
  const id = state.event._id;
  await call('PATCH', `/events/${id}/status`, { token: state.tokenA, body: { action: 'cancel' } });
  const pub = await call('GET', `/public/events/${state.event.slug}`);
  assert.equal(pub.body.status.open, false);
  const del = await call('DELETE', `/events/${id}`, { token: state.tokenA });
  assert.equal(del.status, 200);
  assert.equal((await call('GET', `/events/${id}`, { token: state.tokenA })).status, 404);
});
