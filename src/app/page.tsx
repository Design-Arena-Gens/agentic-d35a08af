import Link from "next/link";

import { BookingForm } from "@/components/booking-form";
import { BookingsList } from "@/components/bookings-list";
import { getBookings } from "@/lib/db";

export default async function Home() {
  const bookings = await getBookings();

  return (
    <main className="flex w-full flex-1 flex-col gap-8 pb-16">
      <header className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-10 text-white shadow-lg">
        <div className="flex flex-col gap-2">
          <span className="text-sm uppercase tracking-[0.3em] text-white/80">Aurora AI receptionist</span>
          <h1 className="text-3xl font-semibold sm:text-4xl">Book calls to confirmed stays without lifting a finger</h1>
          <p className="max-w-2xl text-base text-white/90">
            Incoming callers speak with Aurora, who understands natural requests, captures reservation details, and writes everything into your live booking log.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="rounded-full border border-white/30 px-4 py-1.5 text-white/90">✅ Handles voice calls</div>
          <div className="rounded-full border border-white/30 px-4 py-1.5 text-white/90">🗓 Writes reservations instantly</div>
          <div className="rounded-full border border-white/30 px-4 py-1.5 text-white/90">🧠 Powered by OpenAI</div>
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <BookingsList initialBookings={bookings} />
        <BookingForm />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-zinc-900">Connect a Twilio number</h2>
          <ol className="mt-3 space-y-2 text-sm text-zinc-600">
            <li>1. Provision a phone number in Twilio with voice enabled.</li>
            <li>2. Set the voice webhook URL to <code className="rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-700">https://your-domain/api/twilio/voice</code>.</li>
            <li>3. Deploy to Vercel and update the webhook with the production domain.</li>
          </ol>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-zinc-900">Configure environment</h2>
          <ul className="mt-3 space-y-2 text-sm text-zinc-600">
            <li>• Set <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs text-zinc-700">OPENAI_API_KEY</code> for conversational intelligence.</li>
            <li>• Add Vercel Postgres credentials to persist bookings.</li>
            <li>• Provide Twilio credentials to secure webhook verification.</li>
          </ul>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-zinc-900">Monitor conversations</h2>
          <p className="mt-3 text-sm text-zinc-600">
            Every call is stored with conversation history. Extend the dashboard to review transcripts, send follow-up SMS, or push events to your PMS.
          </p>
          <Link href="https://www.twilio.com/docs/voice" className="mt-4 inline-flex text-sm font-medium text-blue-600 hover:text-blue-700">
            Twilio docs ↗
          </Link>
        </div>
      </section>
    </main>
  );
}
