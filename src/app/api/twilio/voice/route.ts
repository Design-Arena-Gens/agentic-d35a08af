import { NextResponse } from 'next/server';
import VoiceResponse from "twilio/lib/twiml/VoiceResponse";

const voiceId = process.env.TWILIO_SPEECH_VOICE ?? "Polly.Joanna";
const sayVoice = voiceId as any;

export async function POST() {
  const twiml = new VoiceResponse();

  twiml.say(
    {
      voice: sayVoice,
    },
    "Hello! You have reached Aurora, the AI receptionist for the Seaside Boutique Hotel."
  );

  const gather = twiml.gather(
    {
      input: ["speech"],
      speechTimeout: "auto",
      action: "/api/twilio/process",
      method: "POST",
    } as any
  );

  gather.say(
    {
      voice: sayVoice,
    },
    "How may I help you with a reservation today?"
  );

  return new NextResponse(twiml.toString(), {
    headers: { "Content-Type": "text/xml" },
  });
}

export async function GET() {
  return await POST();
}
