import { NextResponse } from "next/server";
import { listRegistrationFields, saveRegistrationFields } from "@/lib/ticketStore";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const { id } = await params;
  const fields = await listRegistrationFields(id);
  return NextResponse.json({ eventId: String(id), fields });
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const fields = Array.isArray(body.fields) ? body.fields : [];
  const saved = await saveRegistrationFields(id, fields);
  return NextResponse.json({ eventId: String(id), fields: saved });
}
