"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Loader2, Ticket } from "lucide-react";
import { fetchRegistrationFields, registerForEventWithTicket } from "@/lib/eventTicketApi";
import EventTicketCard from "./EventTicketCard";

export default function EventRegistrationForm({ eventId, event }) {
  const [fields, setFields] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [customAnswers, setCustomAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    fetchRegistrationFields(eventId).then(setFields).catch(() => setFields([]));

    if (typeof window === "undefined") return;
    try {
      const rawUser = localStorage.getItem("eventra_user");
      if (!rawUser) return;
      const user = JSON.parse(rawUser);
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.name || "";
      setName((prev) => prev || fullName);
      setEmail((prev) => prev || user.email || "");
    } catch {
      // Ignore malformed session payloads and keep the form empty.
    }
  }, [eventId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const data = await registerForEventWithTicket(eventId, {
        name,
        email,
        customAnswers,
        event: {
          id: eventId,
          title: event?.title,
          eventDate: event?.eventDate,
          location: event?.location,
        },
      });
      setResult(data);
    } catch (err) {
      if (err.status === 409 && err.data?.ticket) {
        setResult({
          ticket: err.data.ticket,
          event,
          pdfUrl: err.data.pdfUrl,
        });
        setError(err.message);
      } else {
        setError(err.message || "Could not complete your registration.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (result?.ticket) {
    return (
      <div className="space-y-4">
        {error ? (
          <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl text-xs font-medium">
            {error} Your existing ticket is shown below.
          </div>
        ) : (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-medium">
            Registration confirmed. {result.email?.sent
              ? "A confirmation email with your PDF ticket is on its way."
              : "Download your PDF ticket below. Email delivery is skipped until SMTP is configured."}
          </div>
        )}
        <EventTicketCard ticket={result.ticket} event={result.event || event} qrDataUrl={result.qrDataUrl} />
      </div>
    );
  }

  return (
    <form id="register" onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="ticket-name" className="block text-xs font-semibold text-zinc-700 mb-1">
          Full name
        </label>
        <input
          id="ticket-name"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3.5 py-2.5 text-sm bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b887]"
        />
      </div>
      <div>
        <label htmlFor="ticket-email" className="block text-xs font-semibold text-zinc-700 mb-1">
          Email
        </label>
        <input
          id="ticket-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3.5 py-2.5 text-sm bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b887]"
        />
      </div>
      {fields.map((field) => (
        <div key={field.key}>
          <label htmlFor={`ticket-field-${field.key}`} className="block text-xs font-semibold text-zinc-700 mb-1">
            {field.label} {field.required ? "" : <span className="text-zinc-400">(optional)</span>}
          </label>
          <input
            id={`ticket-field-${field.key}`}
            required={Boolean(field.required)}
            value={customAnswers[field.key] || ""}
            onChange={(e) =>
              setCustomAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))
            }
            className="w-full px-3.5 py-2.5 text-sm bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b887]"
          />
        </div>
      ))}

      {error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3.5 px-6 bg-[#00b887] hover:bg-[#049d73] text-white font-bold text-sm rounded-2xl shadow-md shadow-emerald-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ticket className="w-4 h-4" />}
        <span>{submitting ? "Issuing ticket..." : "Register for this event"}</span>
      </button>
    </form>
  );
}
