import { NextResponse } from "next/server";
import { listTicketsForEvent } from "@/lib/ticketStore";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || "";
  const tickets = await listTicketsForEvent(id, query);
  return NextResponse.json({
    eventId: String(id),
    count: tickets.length,
    tickets,
  });
}
