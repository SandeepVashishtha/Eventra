import { NextResponse } from "next/server";
import { fetchEventSnapshot } from "@/lib/eventTicketApi";
import { sendTicketConfirmationEmail } from "@/lib/mailer";
import { generateTicketPdfBuffer, generateTicketQrDataUrl } from "@/lib/ticketPdf";
import {
  createTicket,
  listRegistrationFields,
  markTicketEmailSent,
} from "@/lib/ticketStore";

export const runtime = "nodejs";

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export async function POST(request, { params }) {
  try {
    const { id: eventId } = await params;
    const body = await request.json().catch(() => ({}));
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const userId = body.userId ? String(body.userId) : null;
    const customAnswers = body.customAnswers && typeof body.customAnswers === "object" ? body.customAnswers : {};

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const fields = await listRegistrationFields(eventId);
    for (const field of fields) {
      if (field.required && !String(customAnswers[field.key] || "").trim()) {
        return NextResponse.json(
          { error: `${field.label} is required.` },
          { status: 400 }
        );
      }
    }

    const ticket = await createTicket({
      eventId,
      userId,
      name,
      email,
      customAnswers,
    });

    const event = (body.event && typeof body.event === "object")
      ? body.event
      : await fetchEventSnapshot(eventId);

    const [qrDataUrl, pdfBuffer] = await Promise.all([
      generateTicketQrDataUrl(ticket.id),
      generateTicketPdfBuffer({ ticket, event }),
    ]);

    let emailResult = { sent: false, reason: "not_attempted" };
    try {
      emailResult = await sendTicketConfirmationEmail({ ticket, event, pdfBuffer });
      if (emailResult.sent) {
        await markTicketEmailSent(ticket.id, true);
        ticket.emailSent = true;
      }
    } catch (error) {
      emailResult = { sent: false, reason: error.message };
    }

    return NextResponse.json(
      {
        ticket,
        event: {
          id: eventId,
          title: event?.title || null,
          eventDate: event?.eventDate || null,
          location: event?.location || null,
        },
        qrDataUrl,
        email: emailResult,
        pdfUrl: `/api/tickets/${ticket.id}/pdf`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === "DUPLICATE_REGISTRATION") {
      const qrDataUrl = await generateTicketQrDataUrl(error.ticket.id);
      return NextResponse.json(
        {
          error: error.message,
          ticket: error.ticket,
          qrDataUrl,
          pdfUrl: `/api/tickets/${error.ticket.id}/pdf`,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Failed to register for this event.", details: error.message },
      { status: 500 }
    );
  }
}
