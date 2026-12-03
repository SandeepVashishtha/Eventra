import { NextResponse } from "next/server";
import { checkInTicket, listTicketsForEvent } from "@/lib/ticketStore";

export const runtime = "nodejs";

function extractTicketId(raw) {
  const value = String(raw || "").trim();
  const prefixed = value.match(/eventra:ticket:([0-9a-f-]{36})/i);
  if (prefixed) return prefixed[1];
  const uuid = value.match(/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i);
  return uuid ? uuid[0] : value;
}

export async function GET(request, { params }) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || searchParams.get("name") || "";
  const tickets = await listTicketsForEvent(id, query);
  return NextResponse.json({ eventId: String(id), tickets });
}

export async function POST(request, { params }) {
  try {
    const { id: eventId } = await params;
    const body = await request.json().catch(() => ({}));
    const ticketId = extractTicketId(body.ticketId || body.qr || body.code);

    if (!ticketId) {
      return NextResponse.json({ error: "Ticket ID is required." }, { status: 400 });
    }

    const result = await checkInTicket({ ticketId, eventId });
    return NextResponse.json({
      ok: true,
      alreadyCheckedIn: result.alreadyCheckedIn,
      ticket: result.ticket,
      message: result.alreadyCheckedIn
        ? `${result.ticket.name} was already checked in.`
        : `${result.ticket.name} is checked in.`,
    });
  } catch (error) {
    const status =
      error.code === "TICKET_NOT_FOUND"
        ? 404
        : error.code === "EVENT_MISMATCH" || error.code === "TICKET_CANCELLED"
          ? 409
          : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
