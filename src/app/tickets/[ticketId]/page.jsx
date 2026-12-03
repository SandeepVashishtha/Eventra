"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getTicket } from "@/lib/eventTicketApi";
import EventTicketCard from "@/components/tickets/EventTicketCard";
import { CardSkeleton } from "@/components/ui/Skeleton";

export default function TicketPage() {
  const params = useParams();
  const ticketId = params?.ticketId;
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ticketId) return;
    getTicket(ticketId)
      .then(setData)
      .catch((err) => setError(err.message || "Ticket not found."));
  }, [ticketId]);

  return (
    <main className="min-h-screen bg-[#f4fbf7] py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs font-bold text-zinc-600">
          <ArrowLeft className="w-4 h-4" />
          Back to dashboard
        </Link>
        {!data && !error ? <CardSkeleton /> : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {data?.ticket ? (
          <EventTicketCard ticket={data.ticket} event={data.event} qrDataUrl={data.qrDataUrl} />
        ) : null}
      </div>
    </main>
  );
}
