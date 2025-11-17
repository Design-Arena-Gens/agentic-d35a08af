'use client';

import { useState } from 'react';
import { useSWRConfig } from 'swr';
import { formatISO } from 'date-fns';

import { cn } from '@/lib/utils';

type BookingFormProps = {
  className?: string;
};

export function BookingForm({ className }: BookingFormProps) {
  const [form, setForm] = useState({
    customerName: '',
    phoneNumber: '',
    bookingDate: '',
    bookingTime: '',
    partySize: '2',
    notes: '',
  });
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const { mutate } = useSWRConfig();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus('submitting');
    setError(null);

    try {
      const bookingDateTime = new Date(`${form.bookingDate}T${form.bookingTime}`);
      if (Number.isNaN(bookingDateTime.getTime())) {
        throw new Error('Please provide a valid date and time.');
      }

      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: form.customerName,
          phoneNumber: form.phoneNumber,
          partySize: Number(form.partySize) || 1,
          bookingTime: formatISO(bookingDateTime),
          notes: form.notes,
          source: 'manual',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create booking.');
      }

      setStatus('success');
      setForm({
        customerName: '',
        phoneNumber: '',
        bookingDate: '',
        bookingTime: '',
        partySize: '2',
        notes: '',
      });
      mutate('/api/bookings');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Unexpected error occurred.');
      setStatus('error');
    }
  };

  return (
    <form onSubmit={handleSubmit} className={cn('space-y-4 rounded-lg border border-zinc-200 bg-white p-6 shadow-sm', className)}>
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">Create booking manually</h2>
        <p className="text-sm text-zinc-500">Log walk-ins or reservations taken outside the AI receptionist.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
          Guest name
          <input
            required
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            value={form.customerName}
            onChange={(event) => setForm((prev) => ({ ...prev, customerName: event.target.value }))}
            placeholder="Jamie Smith"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
          Phone number
          <input
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            value={form.phoneNumber}
            onChange={(event) => setForm((prev) => ({ ...prev, phoneNumber: event.target.value }))}
            placeholder="+1 415 555 1234"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
          Date
          <input
            required
            type="date"
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            value={form.bookingDate}
            onChange={(event) => setForm((prev) => ({ ...prev, bookingDate: event.target.value }))}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
          Time
          <input
            required
            type="time"
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            value={form.bookingTime}
            onChange={(event) => setForm((prev) => ({ ...prev, bookingTime: event.target.value }))}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
          Party size
          <input
            min={1}
            type="number"
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            value={form.partySize}
            onChange={(event) => setForm((prev) => ({ ...prev, partySize: event.target.value }))}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700 sm:col-span-2">
          Notes
          <textarea
            rows={3}
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            value={form.notes}
            onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
            placeholder="Allergies, VIP codes, special handling..."
          />
        </label>
      </div>

      <div className="flex items-center justify-between gap-4">
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {status === 'submitting' ? 'Saving…' : 'Add booking'}
        </button>
        {status === 'success' && <span className="text-sm font-medium text-emerald-600">Booking saved</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  );
}
