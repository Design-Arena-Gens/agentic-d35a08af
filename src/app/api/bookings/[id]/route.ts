import { NextResponse } from "next/server";

import { deleteBooking } from "@/lib/db";

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const bookingId = Number(id);

  if (!Number.isFinite(bookingId)) {
    return NextResponse.json({ error: 'Invalid booking id' }, { status: 400 });
  }

  try {
    await deleteBooking(bookingId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Failed to delete booking', error);
    return NextResponse.json({ error: 'Unable to delete booking' }, { status: 500 });
  }
}
