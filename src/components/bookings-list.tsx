"use client";

import { useState } from "react";
import useSWR from "swr";
import { format } from "date-fns";
import type { Booking } from "@/types/booking";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type BookingsListProps = {
  initialBookings: Booking[];
};

export function BookingsList({ initialBookings }: BookingsListProps) {
  const { data, isLoading, mutate } = useSWR<{ bookings: Booking[] }>("/api/bookings", fetcher, {
    fallbackData: { bookings: initialBookings },
  });

  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const response = await fetch(`/api/bookings/${id}`, { method: "DELETE" });
      if (!response.ok) {
        throw new Error("Failed to remove booking");
      }
      mutate();
    } catch (error) {
      console.error(error);
    } finally {
      setDeletingId(null);
    }
  };

  const bookings = data?.bookings ?? initialBookings;

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
      <div className="border-b border-zinc-100 px-6 py-4">
        <h2 className="text-lg font-semibold text-zinc-900">Upcoming reservations</h2>
        <p className="text-sm text-zinc-500">Live feed of reservations taken through the AI receptionist and manual logs.</p>
      </div>
      <div className="divide-y divide-zinc-100">
        {isLoading ? (
          <div className="px-6 py-8 text-sm text-zinc-500">Loading reservations…</div>
        ) : bookings.length === 0 ? (
          <div className="px-6 py-8 text-sm text-zinc-500">No bookings yet. Your first call will appear here.</div>
        ) : (
          bookings.map((booking) => (
            <div key={booking.id} className="flex flex-col gap-2 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-zinc-900">{booking.customer_name}</span>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-zinc-600">
                    {booking.source}
                  </span>
                </div>
                <div className="mt-1 text-sm text-zinc-600">
                  {format(new Date(booking.booking_time), "EEE, MMM d • h:mm a")} • Party of {booking.party_size ?? "?"}
                </div>
                {booking.phone_number && <div className="text-sm text-zinc-500">📞 {booking.phone_number}</div>}
                {booking.notes && <div className="text-sm text-zinc-500">📝 {booking.notes}</div>}
              </div>
              <button
                onClick={() => handleDelete(booking.id)}
                disabled={deletingId === booking.id}
                className="self-start rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingId === booking.id ? "Removing…" : "Remove"}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
