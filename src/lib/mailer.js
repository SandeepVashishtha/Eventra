import nodemailer from "nodemailer";

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
}

export function createTransport() {
  if (!isSmtpConfigured()) return null;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || "").toLowerCase() === "true",
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          }
        : undefined,
  });
}

export async function sendTicketConfirmationEmail({ ticket, event, pdfBuffer }) {
  const transporter = createTransport();
  if (!transporter) {
    return { sent: false, reason: "smtp_not_configured" };
  }

  const eventTitle = event?.title || "your Eventra event";
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: ticket.email,
    subject: `Your ticket for ${eventTitle}`,
    text: `Hi ${ticket.name},\n\nYou are registered for ${eventTitle}. Your ticket ID is ${ticket.id}. The PDF ticket is attached.\n\nSee you there,\nEventra`,
    html: `
      <div style="font-family:Arial,sans-serif;color:#09382b">
        <h2>You're registered</h2>
        <p>Hi ${ticket.name},</p>
        <p>Your ticket for <strong>${eventTitle}</strong> is confirmed.</p>
        <p>Ticket ID: <code>${ticket.id}</code></p>
        <p>Show the attached PDF (or its QR code) at the venue for check-in.</p>
        <p>— Eventra</p>
      </div>
    `,
    attachments: pdfBuffer
      ? [
          {
            filename: `eventra-ticket-${ticket.id}.pdf`,
            content: pdfBuffer,
            contentType: "application/pdf",
          },
        ]
      : [],
  });

  return { sent: true };
}
