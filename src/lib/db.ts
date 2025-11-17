import { sql } from "@vercel/postgres";
import type { Booking } from "@/types/booking";

type MemoryStore = {
  bookings: Booking[];
  callSessions: Map<string, CallSessionRecord>;
  bookingCounter: number;
};

const memoryStore: MemoryStore =
  (globalThis as any).__auroraMemory ??
  ((globalThis as any).__auroraMemory = {
    bookings: [],
    callSessions: new Map(),
    bookingCounter: 1,
  });

const useMemoryStore = !process.env.POSTGRES_URL;

type Message = {
  role: 'assistant' | 'user';
  content: string;
};

type CallState = {
  customerName?: string;
  phoneNumber?: string;
  partySize?: number;
  bookingDate?: string;
  notes?: string;
  status?: 'collecting' | 'ready' | 'confirmed' | 'closed';
};

type CallSessionRecord = {
  call_sid: string;
  history: Message[];
  state: CallState;
};

export type BookingRecord = Booking;

let initPromise: Promise<void> | null = null;

async function initDb() {
  if (useMemoryStore) {
    return;
  }
  if (!initPromise) {
    initPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS bookings (
          id SERIAL PRIMARY KEY,
          customer_name TEXT NOT NULL,
          phone_number TEXT,
          party_size INTEGER,
          booking_time TIMESTAMPTZ NOT NULL,
          notes TEXT,
          source TEXT NOT NULL DEFAULT 'phone',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS call_sessions (
          call_sid TEXT PRIMARY KEY,
          history JSONB NOT NULL DEFAULT '[]'::jsonb,
          state JSONB NOT NULL DEFAULT '{}'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `;
    })();
  }
  await initPromise;
}

export async function getBookings(): Promise<Booking[]> {
  await initDb();
  if (useMemoryStore) {
    return [...memoryStore.bookings].sort((a, b) => new Date(a.booking_time).getTime() - new Date(b.booking_time).getTime());
  }
  try {
    const result = await sql<Booking>`
      SELECT *
      FROM bookings
      ORDER BY booking_time ASC
      LIMIT 50;
    `;
    return result.rows;
  } catch (error) {
    console.error('Failed to load bookings', error);
    return [];
  }
}

export async function createBooking(data: {
  customerName: string;
  phoneNumber?: string;
  bookingTime: string;
  partySize?: number;
  notes?: string;
  source?: 'phone' | 'manual';
}): Promise<Booking> {
  await initDb();
  const { customerName, phoneNumber, bookingTime, partySize, notes, source = 'phone' } = data;
  if (useMemoryStore) {
    const newBooking: Booking = {
      id: memoryStore.bookingCounter++,
      customer_name: customerName,
      phone_number: phoneNumber ?? null,
      booking_time: bookingTime,
      party_size: partySize ?? null,
      notes: notes ?? null,
      source,
      created_at: new Date().toISOString(),
    };
    memoryStore.bookings.push(newBooking);
    return newBooking;
  }
  const result = await sql<Booking>`
      INSERT INTO bookings (customer_name, phone_number, booking_time, party_size, notes, source)
      VALUES (${customerName}, ${phoneNumber ?? null}, ${bookingTime}, ${partySize ?? null}, ${notes ?? null}, ${source})
      RETURNING *;
    `;
  return result.rows[0];
}

export async function deleteBooking(id: number) {
  await initDb();
  if (useMemoryStore) {
    memoryStore.bookings = memoryStore.bookings.filter((booking) => booking.id !== id);
    return;
  }
  await sql`DELETE FROM bookings WHERE id = ${id};`;
}

export async function loadCallSession(callSid: string): Promise<CallSessionRecord | null> {
  await initDb();
  if (useMemoryStore) {
    return memoryStore.callSessions.get(callSid) ?? null;
  }
  const result = await sql<CallSessionRecord>`
      SELECT call_sid, history, state
      FROM call_sessions
      WHERE call_sid = ${callSid};
    `;
  return result.rows[0] ?? null;
}

export async function saveCallSession(callSid: string, data: { history: Message[]; state: CallState }) {
  await initDb();
  if (useMemoryStore) {
    memoryStore.callSessions.set(callSid, { call_sid: callSid, history: data.history, state: data.state });
    return;
  }
  await sql`
      INSERT INTO call_sessions (call_sid, history, state)
      VALUES (${callSid}, ${JSON.stringify(data.history)}, ${JSON.stringify(data.state)})
      ON CONFLICT (call_sid)
      DO UPDATE SET history = EXCLUDED.history, state = EXCLUDED.state, updated_at = NOW();
    `;
}

export async function clearCallSession(callSid: string) {
  await initDb();
  if (useMemoryStore) {
    memoryStore.callSessions.delete(callSid);
    return;
  }
  await sql`DELETE FROM call_sessions WHERE call_sid = ${callSid};`;
}
