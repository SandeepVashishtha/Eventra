import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * File-backed ticket database.
 *
 * Tables:
 *   tickets
 *     id            TEXT PK   UUID
 *     eventId       TEXT
 *     userId        TEXT NULL
 *     name          TEXT
 *     email         TEXT
 *     customAnswers JSON
 *     status        TEXT      registered | checked_in | cancelled
 *     registeredAt  TEXT ISO
 *     checkedInAt   TEXT NULL
 *     emailSent     BOOLEAN
 *     UNIQUE(eventId, lower(email))
 *
 *   registration_fields
 *     eventId       TEXT PK
 *     fields        JSON      [{ key, label, type, required }]
 */

export const TICKET_STATUS = {
  REGISTERED: "registered",
  CHECKED_IN: "checked_in",
  CANCELLED: "cancelled",
};

export const DEFAULT_REGISTRATION_FIELDS = [
  { key: "organization", label: "Organization / College", type: "text", required: false },
  { key: "notes", label: "Notes for organizer", type: "text", required: false },
];

const DEFAULT_DB = {
  tickets: [],
  registrationFields: {},
};

let writeQueue = Promise.resolve();
let storePathOverride = null;

export function setStorePathForTests(storePath) {
  storePathOverride = storePath;
  writeQueue = Promise.resolve();
}

export function getStorePath() {
  if (storePathOverride) return storePathOverride;
  if (process.env.EVENTRA_TICKET_STORE_PATH) {
    return process.env.EVENTRA_TICKET_STORE_PATH;
  }
  return path.join(process.cwd(), "data", "tickets.json");
}

async function readDb() {
  const storePath = getStorePath();
  try {
    const raw = await readFile(storePath, "utf8");
    const parsed = JSON.parse(raw);
    return {
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      registrationFields:
        parsed.registrationFields && typeof parsed.registrationFields === "object"
          ? parsed.registrationFields
          : {},
    };
  } catch (error) {
    if (error?.code === "ENOENT") {
      return structuredClone(DEFAULT_DB);
    }
    throw error;
  }
}

async function writeDb(db) {
  const storePath = getStorePath();
  await mkdir(path.dirname(storePath), { recursive: true });
  const payload = `${JSON.stringify(db, null, 2)}\n`;
  await writeFile(storePath, payload, "utf8");
}

function withLock(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

export function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

export function getRegistrationFields(db, eventId) {
  const configured = db.registrationFields?.[String(eventId)];
  if (Array.isArray(configured) && configured.length > 0) {
    return configured;
  }
  return DEFAULT_REGISTRATION_FIELDS;
}

export async function listRegistrationFields(eventId) {
  const db = await readDb();
  return getRegistrationFields(db, eventId);
}

export async function saveRegistrationFields(eventId, fields) {
  return withLock(async () => {
    const db = await readDb();
    db.registrationFields[String(eventId)] = Array.isArray(fields) ? fields : [];
    await writeDb(db);
    return db.registrationFields[String(eventId)];
  });
}

export async function createTicket({ eventId, userId, name, email, customAnswers = {} }) {
  return withLock(async () => {
    const db = await readDb();
    const normalizedEmail = normalizeEmail(email);
    const existing = db.tickets.find(
      (ticket) =>
        String(ticket.eventId) === String(eventId) &&
        normalizeEmail(ticket.email) === normalizedEmail &&
        ticket.status !== TICKET_STATUS.CANCELLED
    );

    if (existing) {
      const error = new Error("You are already registered for this event.");
      error.code = "DUPLICATE_REGISTRATION";
      error.ticket = existing;
      throw error;
    }

    const ticket = {
      id: randomUUID(),
      eventId: String(eventId),
      userId: userId ? String(userId) : null,
      name: String(name).trim(),
      email: normalizedEmail,
      customAnswers,
      status: TICKET_STATUS.REGISTERED,
      registeredAt: new Date().toISOString(),
      checkedInAt: null,
      emailSent: false,
    };

    db.tickets.push(ticket);
    await writeDb(db);
    return ticket;
  });
}

export async function markTicketEmailSent(ticketId, sent) {
  return withLock(async () => {
    const db = await readDb();
    const ticket = db.tickets.find((item) => item.id === ticketId);
    if (!ticket) return null;
    ticket.emailSent = Boolean(sent);
    await writeDb(db);
    return ticket;
  });
}

export async function getTicketById(ticketId) {
  const db = await readDb();
  return db.tickets.find((ticket) => ticket.id === ticketId) || null;
}

export async function listTicketsForEvent(eventId, query = "") {
  const db = await readDb();
  const needle = String(query || "")
    .trim()
    .toLowerCase();

  return db.tickets
    .filter((ticket) => String(ticket.eventId) === String(eventId))
    .filter((ticket) => {
      if (!needle) return true;
      return (
        ticket.name.toLowerCase().includes(needle) ||
        ticket.email.toLowerCase().includes(needle) ||
        ticket.id.toLowerCase().includes(needle)
      );
    })
    .sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt));
}

export async function listTicketsForEmail(email) {
  const db = await readDb();
  const normalizedEmail = normalizeEmail(email);
  return db.tickets
    .filter((ticket) => normalizeEmail(ticket.email) === normalizedEmail)
    .sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt));
}

export async function checkInTicket({ ticketId, eventId }) {
  return withLock(async () => {
    const db = await readDb();
    const ticket = db.tickets.find((item) => item.id === ticketId);

    if (!ticket) {
      const error = new Error("Ticket not found.");
      error.code = "TICKET_NOT_FOUND";
      throw error;
    }

    if (eventId && String(ticket.eventId) !== String(eventId)) {
      const error = new Error("This ticket belongs to a different event.");
      error.code = "EVENT_MISMATCH";
      throw error;
    }

    if (ticket.status === TICKET_STATUS.CANCELLED) {
      const error = new Error("This ticket has been cancelled.");
      error.code = "TICKET_CANCELLED";
      throw error;
    }

    if (ticket.status === TICKET_STATUS.CHECKED_IN) {
      return { ticket, alreadyCheckedIn: true };
    }

    ticket.status = TICKET_STATUS.CHECKED_IN;
    ticket.checkedInAt = new Date().toISOString();
    await writeDb(db);
    return { ticket, alreadyCheckedIn: false };
  });
}
