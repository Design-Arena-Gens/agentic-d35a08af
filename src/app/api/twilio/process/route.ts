import { NextResponse } from 'next/server';
import VoiceResponse from "twilio/lib/twiml/VoiceResponse";

import { runReceptionistAgent } from "@/lib/ai";
import { clearCallSession, createBooking, loadCallSession, saveCallSession } from "@/lib/db";

const voiceId = process.env.TWILIO_SPEECH_VOICE ?? "Polly.Joanna";
const sayVoice = voiceId as any;

function xmlResponse(twiml: VoiceResponse) {
  return new NextResponse(twiml.toString(), { headers: { "Content-Type": "text/xml" } });
}

export async function POST(request: Request) {
  const formData = await request.formData();

  const callSid = (formData.get("CallSid") as string) ?? "";
  const speech = ((formData.get("SpeechResult") as string) ?? "").trim();

  const twiml = new VoiceResponse();

  if (!callSid) {
    twiml.say({ voice: sayVoice }, "There was an issue identifying this call. Please try again later.");
    twiml.hangup();
    return xmlResponse(twiml);
  }

  if (!speech) {
    const gather = twiml.gather(
      {
        input: ["speech"],
        speechTimeout: "auto",
        action: "/api/twilio/process",
        method: "POST",
      } as any
    );
    gather.say({ voice: sayVoice }, "I'm sorry, I didn't catch that. Could you please repeat your request?");
    return xmlResponse(twiml);
  }

  const existingSession = await loadCallSession(callSid);
  const history = existingSession?.history ?? [];
  const state = existingSession?.state ?? { status: 'collecting' as const };

  const agentResult = await runReceptionistAgent({
    history: [...history],
    state,
    userMessage: speech,
  });

  const newHistory = [
    ...history,
    { role: "user" as const, content: speech },
    { role: "assistant" as const, content: agentResult.reply },
  ];

  let shouldContinue = true;

  if (agentResult.action === "create_booking") {
    const bookingDetails = agentResult.booking ?? {};
    if (bookingDetails.customerName && bookingDetails.bookingDate) {
      const bookingTime = new Date(bookingDetails.bookingDate);
      if (Number.isNaN(bookingTime.getTime())) {
        const gather = twiml.gather(
          {
            input: ["speech"],
            speechTimeout: "auto",
            action: "/api/twilio/process",
            method: "POST",
          } as any
        );
        gather.say({ voice: sayVoice }, "I didn't quite understand the date and time. Could you share the booking time again?");
        await saveCallSession(callSid, { history: newHistory, state: agentResult.updatedState });
        return xmlResponse(twiml);
      }

      await createBooking({
        customerName: bookingDetails.customerName,
        phoneNumber: bookingDetails.phoneNumber,
        bookingTime: bookingTime.toISOString(),
        partySize: bookingDetails.partySize,
        notes: bookingDetails.notes,
        source: "phone",
      });

      shouldContinue = false;
      twiml.say({ voice: sayVoice }, agentResult.reply);
      twiml.say({ voice: sayVoice }, "Your reservation is confirmed. We look forward to hosting you. Goodbye!");
      twiml.hangup();
      await clearCallSession(callSid);
      return xmlResponse(twiml);
    }
  }

  if (agentResult.action === "goodbye") {
    shouldContinue = false;
    twiml.say({ voice: sayVoice }, agentResult.reply);
    twiml.say({ voice: sayVoice }, "Thank you for calling. Have a wonderful day!");
    twiml.hangup();
    await clearCallSession(callSid);
    return xmlResponse(twiml);
  }

  await saveCallSession(callSid, { history: newHistory, state: agentResult.updatedState });

  if (shouldContinue) {
    const gather = twiml.gather(
      {
        input: ["speech"],
        speechTimeout: "auto",
        action: "/api/twilio/process",
        method: "POST",
      } as any
    );
    gather.say({ voice: sayVoice }, agentResult.reply);
  } else {
    twiml.say({ voice: sayVoice }, agentResult.reply);
    twiml.hangup();
  }

  return xmlResponse(twiml);
}
