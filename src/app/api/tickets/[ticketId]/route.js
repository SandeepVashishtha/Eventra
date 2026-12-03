import { NextResponse } from "next/server";
import { generateTicketQrDataUrl } from "@/lib/ticketPdf";
import { getTicketById } from "@/lib/ticketStore";
import { fetchEventSnapshot } from "@/lib/eventTicketApi";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const { ticketId } = await params;
  const ticket = await getTicketById(ticketId);
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  const [qrDataUrl, event] = await Promise.all([
    generateTicketQrDataUrl(ticket.id),
    fetchEventSnapshot(ticket.eventId),
  ]);

  return NextResponse.json({
    ticket,
    event: {
      id: ticket.eventId,
      title: event?.title || null,
      eventDate: event?.eventDate || null,
      location: event?.location || null,
    },
    qrDataUrl,
    pdfUrl: `/api/tickets/${ticket.id}/pdf`,
  });
}
