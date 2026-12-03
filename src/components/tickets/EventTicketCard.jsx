"use client";

import React from "react";
import Link from "next/link";
import { Calendar, Download, MapPin, QrCode, User } from "lucide-react";
import { formatEventDate, formatEventTime } from "@/lib/dateUtils";

export default function EventTicketCard({ ticket, event, qrDataUrl }) {
  const eventTitle = event?.title || ticket?.eventTitle || "Eventra Event";
  const eventDate = event?.eventDate || ticket?.eventDate;
  const location = event?.location || ticket?.location || "Venue TBA";

  return (
    <article className="bg-white border border-emerald-900/10 rounded-3xl overflow-hidden shadow-md">
      <div className="bg-[#09382b] text-white px-6 py-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-200">Eventra Ticket</p>
          <h2 className="text-lg font-black mt-1">{eventTitle}</h2>
        </div>
        <QrCode className="w-6 h-6 text-[#00b887]" />
      </div>

      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-3 text-sm">
          <div className="flex items-center gap-2 text-zinc-700">
            <User className="w-4 h-4 text-[#00b887]" />
            <span className="font-bold">{ticket.name}</span>
          </div>
          <div className="flex items-center gap-2 text-zinc-600">
            <Calendar className="w-4 h-4 text-[#00b887]" />
            <span>
              {formatEventDate(eventDate)} · {formatEventTime(eventDate)}
            </span>
          </div>
          <div className="flex items-center gap-2 text-zinc-600">
            <MapPin className="w-4 h-4 text-[#00b887]" />
            <span>{location}</span>
          </div>
          <p className="text-[11px] font-mono text-zinc-500 break-all">ID {ticket.id}</p>
        </div>

        <div className="flex flex-col items-center justify-center gap-3">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrDataUrl} alt={`QR code for ticket ${ticket.id}`} className="w-40 h-40" />
          ) : null}
          <a
            href={`/api/tickets/${ticket.id}/pdf`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#00b887] hover:bg-[#049d73] text-white text-xs font-bold rounded-xl"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </a>
          <Link href={`/tickets/${ticket.id}`} className="text-xs font-bold text-[#00b887] hover:underline">
            Open ticket page
          </Link>
        </div>
      </div>
    </article>
  );
}
