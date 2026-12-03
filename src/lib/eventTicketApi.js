const API_BASE_URL = "https://eventra-backend-springboot-eybhdvaubxcua7ha.centralindia-01.azurewebsites.net";

async function parseJson(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export async function fetchRegistrationFields(eventId) {
  const res = await fetch(`/api/events/${eventId}/registration-fields`);
  const data = await parseJson(res);
  return Array.isArray(data.fields) ? data.fields : [];
}

export async function registerForEventWithTicket(eventId, payload) {
  const res = await fetch(`/api/events/${eventId}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    const error = new Error(data.error || "Could not complete registration.");
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export async function getTicket(ticketId) {
  const res = await fetch(`/api/tickets/${ticketId}`);
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(data.error || "Ticket not found.");
  }
  return data;
}

export async function getMyTickets(email) {
  const res = await fetch(`/api/tickets?email=${encodeURIComponent(email)}`);
  const data = await parseJson(res);
  return Array.isArray(data.tickets) ? data.tickets : [];
}

export async function searchEventTickets(eventId, query = "") {
  const url = query
    ? `/api/events/${eventId}/tickets?q=${encodeURIComponent(query)}`
    : `/api/events/${eventId}/tickets`;
  const res = await fetch(url);
  const data = await parseJson(res);
  return Array.isArray(data.tickets) ? data.tickets : [];
}

export async function checkInTicket(eventId, ticketId) {
  const res = await fetch(`/api/events/${eventId}/check-in`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ticketId }),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(data.error || "Check-in failed.");
  }
  return data;
}

export async function fetchEventSnapshot(eventId) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/events/${eventId}`, {
      cache: "no-store",
    });
    if (res.ok) return await res.json();
  } catch {
    // Fall through to a local placeholder when the live API is unreachable.
  }
  return {
    id: eventId,
    title: `Eventra Event ${eventId}`,
    location: "Venue TBA",
    eventDate: null,
  };
}
