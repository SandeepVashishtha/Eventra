import { NextResponse } from "next/server";
import { listTicketsForEmail } from "@/lib/ticketStore";

export const runtime = "nodejs";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email") || "";
  if (!email) {
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }
  const tickets = await listTicketsForEmail(email);
  return NextResponse.json({ tickets });
}
