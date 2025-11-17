import { NextResponse } from 'next/server';
import { z } from 'zod';

import { createBooking, getBookings } from '@/lib/db';

const createBookingSchema = z.object({
  customerName: z.string().min(2),
  phoneNumber: z.string().min(7).optional(),
  partySize: z.coerce.number().int().positive().optional(),
  bookingTime: z.string(),
  notes: z.string().optional(),
  source: z.enum(['phone', 'manual']).default('manual'),
});

export async function GET() {
  try {
    const bookings = await getBookings();
    return NextResponse.json({ bookings });
  } catch (error) {
    console.error('Failed to fetch bookings', error);
    return NextResponse.json({ error: 'Unable to load bookings' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const parsed = createBookingSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payload', details: parsed.error.flatten() }, { status: 400 });
    }

    const booking = await createBooking(parsed.data);
    return NextResponse.json({ booking });
  } catch (error) {
    console.error('Failed to create booking', error);
    return NextResponse.json({ error: 'Unable to create booking' }, { status: 500 });
  }
}
