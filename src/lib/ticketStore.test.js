import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import * as store from "./ticketStore.js";

describe("ticket store", { concurrency: 1 }, () => {

test("creates a unique ticket and prevents duplicate email registration", async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "eventra-tickets-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  store.setStorePathForTests(path.join(dir, "tickets.json"));
  try {
    const ticket = await store.createTicket({
      eventId: "42",
      name: "Ada Lovelace",
      email: "ada@example.com",
      customAnswers: { organization: "Analytical Engine" },
    });

    assert.equal(ticket.eventId, "42");
    assert.equal(ticket.email, "ada@example.com");
    assert.match(ticket.id, /^[0-9a-f-]{36}$/i);
    assert.equal(ticket.status, store.TICKET_STATUS.REGISTERED);

    await assert.rejects(
      () =>
        store.createTicket({
          eventId: "42",
          name: "Ada L",
          email: "ADA@example.com",
        }),
      /already registered/i
    );
  } finally {
    store.setStorePathForTests(null);
  }
});

test("check-in validates ticket and marks attendance", async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "eventra-tickets-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  store.setStorePathForTests(path.join(dir, "tickets.json"));
  try {
    const ticket = await store.createTicket({
      eventId: "7",
      name: "Grace Hopper",
      email: "grace@example.com",
    });

    await assert.rejects(
      () => store.checkInTicket({ ticketId: ticket.id, eventId: "99" }),
      /different event/i
    );

    const first = await store.checkInTicket({ ticketId: ticket.id, eventId: "7" });
    assert.equal(first.alreadyCheckedIn, false);
    assert.equal(first.ticket.status, store.TICKET_STATUS.CHECKED_IN);

    const second = await store.checkInTicket({ ticketId: ticket.id, eventId: "7" });
    assert.equal(second.alreadyCheckedIn, true);

    const matches = await store.listTicketsForEvent("7", "grace");
    assert.equal(matches.length, 1);
    assert.equal(matches[0].name, "Grace Hopper");
  } finally {
    store.setStorePathForTests(null);
  }
});
});
