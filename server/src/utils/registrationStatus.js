// Can a visitor register for this event right now?
// Returns { open: true/false, reason: 'why not', seatsLeft: number or null }
function getRegistrationStatus(event, tickets) {
  // Seats left = smaller of (ticket seats left) and (event limit left)
  let seatsLeft = 0;
  for (const t of tickets) seatsLeft += Math.max(t.quantity - t.sold, 0);

  if (event.maxRegistrations > 0) {
    const eventSeatsLeft = Math.max(event.maxRegistrations - event.registrationCount, 0);
    seatsLeft = Math.min(seatsLeft, eventSeatsLeft);
  }

  const now = new Date();
  let reason = null;

  if (event.status === 'cancelled') reason = 'This event has been cancelled';
  else if (event.status !== 'published') reason = 'Registrations are not open';
  else if (event.registrationsClosed) reason = 'Registrations are closed';
  else if (event.registrationStart && now < event.registrationStart) reason = 'Registrations have not started yet';
  else if (event.registrationEnd && now > event.registrationEnd) reason = 'Registrations have ended';
  else if (seatsLeft <= 0) reason = 'Sold out! All seats are taken';

  return { open: reason === null, reason, seatsLeft };
}

module.exports = getRegistrationStatus;
