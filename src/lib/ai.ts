import OpenAI from 'openai';
import { z } from 'zod';

import type { Booking } from '@/types/booking';

export type ConversationMessage = {
  role: 'assistant' | 'user';
  content: string;
};

export type ConversationState = {
  customerName?: string;
  phoneNumber?: string;
  partySize?: number;
  bookingDate?: string;
  notes?: string;
  status?: 'collecting' | 'ready' | 'confirmed' | 'closed';
};

type AgentResult = {
  reply: string;
  action: 'request_info' | 'create_booking' | 'confirm_booking' | 'goodbye';
  booking?: {
    customerName?: string;
    phoneNumber?: string;
    partySize?: number;
    bookingDate?: string;
    notes?: string;
  };
  missingFields?: string[];
  updatedState: ConversationState;
};

const responseSchema = z.object({
  reply: z.string(),
  action: z.enum(['request_info', 'create_booking', 'confirm_booking', 'goodbye']),
  missingFields: z.array(z.string()).optional(),
  booking: z
    .object({
      customerName: z.string().optional(),
      phoneNumber: z.string().optional(),
      partySize: z.coerce.number().optional(),
      bookingDate: z.string().optional(),
      notes: z.string().optional(),
    })
    .optional(),
});

const openaiClient = process.env.OPENAI_API_KEY
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  : null;

const receptionistPersona = `You are Aurora, an upbeat AI receptionist for a busy boutique hotel. You answer phone calls, gather booking details, and confirm reservations.

Always collect:
- guest full name
- contact phone number
- date and time of stay or appointment
- party size (number of guests)
- special notes or requests

If any information is missing, politely ask the caller for the missing detail.

When you have everything, confirm the reservation details back to the caller and set action=create_booking.

If the caller says goodbye or no longer needs help, respond courteously and set action=goodbye.

Always respond in a single, concise paragraph.`;

export async function runReceptionistAgent(params: {
  history: ConversationMessage[];
  state: ConversationState;
  userMessage: string;
}): Promise<AgentResult> {
  const { history, state, userMessage } = params;

  if (!openaiClient) {
    // Fallback heuristic
    const updatedState = { ...state };
    return {
      reply: "I'm unable to access my AI brain right now, but I'll pass your message to a human team member as soon as possible.",
      action: 'goodbye',
      updatedState,
    };
  }

  const messages = [
    { role: 'system' as const, content: receptionistPersona },
    ...history,
    { role: 'user' as const, content: userMessage },
  ];

  const completion = await openaiClient.chat.completions.create({
    model: 'gpt-4o-mini',
    response_format: { type: 'json_object' },
    messages,
    temperature: 0.5,
  });

  const content = completion.choices[0]?.message?.content ?? '{}';
  const parsed = responseSchema.safeParse(JSON.parse(content));

  if (!parsed.success) {
    return {
      reply: "I'm sorry, something went wrong while processing your request. Could you please repeat that?",
      action: 'request_info',
      updatedState: state,
    };
  }

  const { reply, action, booking, missingFields } = parsed.data;
  const updatedState: ConversationState = {
    ...state,
    ...booking,
    status: action === 'goodbye' ? 'closed' : action === 'create_booking' ? 'ready' : 'collecting',
  };

  return {
    reply,
    action,
    booking,
    missingFields,
    updatedState,
  };
}

export function formatBookingSummary(booking: Booking) {
  return `${booking.customer_name} on ${new Date(booking.booking_time).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })} for ${booking.party_size ?? 'unspecified'} guest(s).`;
}
