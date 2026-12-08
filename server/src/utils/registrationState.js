// Decides whether a public visitor can register right now, and why not.
function registrationState(event, tickets, now = new Date()) {
  const remainingByTickets = tickets.reduce((sum, t) => sum + Math.max(t.quantity - t.sold, 0), 0);
  const remainingByEvent = event.maxRegistrations > 0
    ? Math.max(event.maxRegistrations - event.registrationCount, 0)
    : Infinity;
  const seatsLeft = Math.min(remainingByTickets, remainingByEvent);

  let reason = null;
  if (event.status === 'cancelled') reason = 'This event has been cancelled';
  else if (event.status !== 'published') reason = 'Registrations are not open';
  else if (event.registrationsClosed) reason = 'Registrations are closed';
  else if (event.registrationStart && now < event.registrationStart) reason = 'Registrations have not started yet';
  else if (event.registrationEnd && now > event.registrationEnd) reason = 'Registrations have ended';
  else if (tickets.length === 0) reason = 'No tickets available';
  else if (seatsLeft <= 0) reason = 'Sold out: all seats are taken';

  return { open: !reason, reason, seatsLeft: seatsLeft === Infinity ? null : seatsLeft };
}

module.exports = registrationState;
