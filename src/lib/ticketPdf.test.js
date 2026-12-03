import assert from "node:assert/strict";
import test from "node:test";
import { generateTicketPdfBuffer, generateTicketQrDataUrl } from "./ticketPdf.js";

test("generates a QR data URL for a UUID ticket", async () => {
  const ticketId = "11111111-2222-4333-8444-555555555555";
  const dataUrl = await generateTicketQrDataUrl(ticketId);
  assert.match(dataUrl, /^data:image\/png;base64,/);
});

test("renders a PDF ticket with registrant details", async () => {
  const pdf = await generateTicketPdfBuffer({
    ticket: {
      id: "11111111-2222-4333-8444-555555555555",
      name: "Alan Turing",
      email: "alan@example.com",
    },
    event: {
      title: "Computing Machines Workshop",
      eventDate: "2026-04-12T10:00:00Z",
      location: "Bletchley Park",
    },
  });

  assert.ok(Buffer.isBuffer(pdf));
  assert.ok(pdf.length > 500);
  assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
});
