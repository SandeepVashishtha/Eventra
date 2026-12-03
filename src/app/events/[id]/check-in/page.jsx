"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Search,
  ScanLine,
  AlertCircle,
  UserRoundSearch,
} from "lucide-react";
import { checkInTicket, searchEventTickets } from "@/lib/eventTicketApi";
import { getEventById } from "@/lib/api";
import TicketQrScanner from "@/components/tickets/TicketQrScanner";

export default function EventCheckInPage() {
  const params = useParams();
  const eventId = params?.id;
  const [event, setEvent] = useState(null);
  const [query, setQuery] = useState("");
  const [tickets, setTickets] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [lastScan, setLastScan] = useState("");

  const loadTickets = useCallback(async (search = "") => {
    if (!eventId) return;
    const results = await searchEventTickets(eventId, search);
    setTickets(results);
  }, [eventId]);

  useEffect(() => {
    if (!eventId) return;
    getEventById(eventId).then(setEvent).catch(() => setEvent(null));
    loadTickets();
  }, [eventId, loadTickets]);

  const handleCheckIn = async (ticketId) => {
    if (!ticketId || ticketId === lastScan) return;
    setLastScan(ticketId);
    setError("");
    setMessage("");
    try {
      const result = await checkInTicket(eventId, ticketId);
      setMessage(result.message);
      await loadTickets(query);
    } catch (err) {
      setError(err.message || "Could not check in this ticket.");
    } finally {
      setTimeout(() => setLastScan(""), 2500);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setError("");
    await loadTickets(query);
  };

  return (
    <main className="min-h-screen bg-[#f4fbf7] py-10">
      <div className="max-w-6xl mx-auto px-4 space-y-6">
        <Link href={`/events/${eventId}`} className="inline-flex items-center gap-2 text-xs font-bold text-zinc-600">
          <ArrowLeft className="w-4 h-4" />
          Back to event
        </Link>

        <div className="bg-white border border-emerald-900/10 rounded-3xl p-6 shadow-md space-y-2">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black">
            <ScanLine className="w-3.5 h-3.5" />
            Organizer Check-in
          </span>
          <h1 className="text-2xl font-black text-zinc-900">{event?.title || "Event check-in"}</h1>
          <p className="text-sm text-zinc-600">
            Scan a ticket QR code or search attendees by name to mark them present.
          </p>
        </div>

        {message && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-sm flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            {message}
          </div>
        )}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-emerald-900/10 rounded-3xl p-6 shadow-md space-y-4">
            <h2 className="text-sm font-extrabold text-zinc-900">QR scanner</h2>
            <TicketQrScanner onScan={handleCheckIn} />
          </section>

          <section className="bg-white border border-emerald-900/10 rounded-3xl p-6 shadow-md space-y-4">
            <h2 className="text-sm font-extrabold text-zinc-900 flex items-center gap-2">
              <UserRoundSearch className="w-4 h-4 text-[#00b887]" />
              Manual search
            </h2>
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, email, or ticket ID"
                className="flex-1 px-3.5 py-2.5 text-sm bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b887]"
              />
              <button type="submit" className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-xs font-bold">
                <Search className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {tickets.length === 0 ? (
                <p className="text-xs text-zinc-500 py-8 text-center">No matching attendees yet.</p>
              ) : (
                tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-zinc-200"
                  >
                    <div>
                      <div className="text-sm font-bold text-zinc-900">{ticket.name}</div>
                      <div className="text-xs text-zinc-500">{ticket.email}</div>
                      <div className="text-[11px] font-mono text-zinc-400">{ticket.id}</div>
                    </div>
                    {ticket.status === "checked_in" ? (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg">
                        Checked in
                      </span>
                    ) : (
                      <button
                        onClick={() => handleCheckIn(ticket.id)}
                        className="px-3 py-1.5 bg-[#00b887] text-white text-xs font-bold rounded-lg"
                      >
                        Check in
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
