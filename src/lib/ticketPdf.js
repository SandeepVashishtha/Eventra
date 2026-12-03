import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import QRCode from "qrcode";

function formatWhen(value) {
  if (!value) return "Date TBD";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export async function generateTicketQrDataUrl(ticketId) {
  return QRCode.toDataURL(ticketId, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 280,
    color: { dark: "#09382b", light: "#ffffff" },
  });
}

export async function generateTicketPdfBuffer({ ticket, event }) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([420, 620]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  page.drawRectangle({
    x: 0,
    y: 0,
    width: 420,
    height: 620,
    color: rgb(0.957, 0.984, 0.969),
  });
  page.drawRectangle({
    x: 28,
    y: 28,
    width: 364,
    height: 564,
    color: rgb(1, 1, 1),
    borderColor: rgb(0, 0.722, 0.529),
    borderWidth: 2,
  });

  page.drawText("EVENTRA TICKET", {
    x: 48,
    y: 548,
    size: 11,
    font: bold,
    color: rgb(0, 0.722, 0.529),
  });

  const title = String(event?.title || "Eventra Event").slice(0, 48);
  page.drawText(title, {
    x: 48,
    y: 518,
    size: 18,
    font: bold,
    color: rgb(0.035, 0.22, 0.169),
  });

  const lines = [
    ["Attendee", ticket.name],
    ["Email", ticket.email],
    ["Date", formatWhen(event?.eventDate)],
    ["Venue", event?.location || "Online / Virtual"],
    ["Ticket ID", ticket.id],
  ];

  let y = 470;
  for (const [label, value] of lines) {
    page.drawText(label.toUpperCase(), {
      x: 48,
      y,
      size: 8,
      font: bold,
      color: rgb(0.44, 0.5, 0.48),
    });
    page.drawText(String(value || "—").slice(0, 54), {
      x: 48,
      y: y - 16,
      size: 11,
      font,
      color: rgb(0.09, 0.09, 0.11),
    });
    y -= 48;
  }

  const qrDataUrl = await generateTicketQrDataUrl(ticket.id);
  const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64");
  const qrImage = await pdf.embedPng(qrBytes);
  page.drawImage(qrImage, {
    x: 130,
    y: 56,
    width: 160,
    height: 160,
  });

  page.drawText("Present this QR code at the venue for check-in.", {
    x: 62,
    y: 42,
    size: 8,
    font,
    color: rgb(0.44, 0.5, 0.48),
  });

  return Buffer.from(await pdf.save());
}
