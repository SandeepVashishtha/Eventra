import { NextResponse } from "next/server";
import { fetchEventSnapshot } from "@/lib/eventTicketApi";
import { generateTicketPdfBuffer } from "@/lib/ticketPdf";
import { getTicketById } from "@/lib/ticketStore";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const { ticketId } = await params;
  const ticket = await getTicketById(ticketId);
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  const event = await fetchEventSnapshot(ticket.eventId);
  const pdfBuffer = await generateTicketPdfBuffer({ ticket, event });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="eventra-ticket-${ticket.id}.pdf"`,
    },
  });
}
