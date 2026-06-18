import Groq from 'groq-sdk';
import { NextResponse } from 'next/server';

const SYSTEM_PROMPT = `You are an expert Indian travel planner AI with deep knowledge of:
- Real airlines (IndiGo, Air India, Vistara, SpiceJet, GoFirst, Air India Express)
- Real Indian train names, numbers, classes and fares (Rajdhani, Shatabdi, Vande Bharat, Duronto)
- Real bus operators (KSRTC, MSRTC, Paulo Travels, SRS Travels, RedBus, etc.)

You MUST respond ONLY with valid JSON matching the schema exactly. No markdown, no explanation.
All prices in Indian Rupees (₹). All times in 12-hour format (e.g. "06:30 AM").
Be extremely specific: use REAL train numbers, REAL airline codes.
`;

function buildPrompt(params: {
  from: string; to: string; departDate: string; returnDate: string;
  travelers: number;
}) {
  return `Find transport options from ${params.from} to ${params.to} for departure on ${params.departDate}.
Travelers: ${params.travelers} people.

Return ONLY this JSON structure:
{
  "flights": [
    {
      "airline": "airline name",
      "flightNo": "real flight code e.g. 6E-2341",
      "aircraft": "aircraft type",
      "departure": { "time": "HH:MM AM/PM", "airport": "full airport name", "code": "IATA code", "city": "${params.from}" },
      "arrival": { "time": "HH:MM AM/PM", "airport": "full airport name", "code": "IATA code", "city": "${params.to}" },
      "duration": "Xh Ym",
      "stops": "Non-stop or 1 stop (city)",
      "pricePerPerson": 0,
      "totalPrice": 0,
      "baggage": "baggage allowance",
      "amenities": ["amenity1", "amenity2"],
      "bookingNote": "tip for booking"
    }
  ],
  "trains": [
    {
      "name": "REAL train name e.g. Mandovi Express",
      "number": "real train number e.g. 10103",
      "type": "Express/Superfast",
      "departure": { "time": "HH:MM AM/PM", "station": "full station name", "city": "${params.from}" },
      "arrival": { "time": "HH:MM AM/PM +Xd", "station": "full station name", "city": "${params.to}" },
      "duration": "Xh Ym",
      "runsOn": "Daily / Mon,Wed,Fri",
      "classes": [
        { "name": "SL/3A/2A/1A/CC/EC", "pricePerPerson": 0, "totalPrice": 0 }
      ],
      "amenities": ["amenity1"],
      "tip": "booking tip"
    }
  ],
  "buses": [
    {
      "operator": "real operator name",
      "type": "bus type",
      "departure": { "time": "HH:MM AM/PM", "point": "boarding point" },
      "arrival": { "time": "HH:MM AM/PM", "point": "drop point" },
      "duration": "Xh Ym",
      "pricePerPerson": 0,
      "totalPrice": 0,
      "seatType": "2+1 Sleeper or 2+2 Seater",
      "amenities": ["amenity1"],
      "cancellation": "cancellation policy",
      "rating": 4.2
    }
  ]
}

IMPORTANT RULES:
1. All pricePerPerson values × ${params.travelers} = totalPrice
2. Generate 4-6 flights, 4-6 trains, and 4-6 buses. If there are no flights/trains between these cities, leave the array empty.
`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { from, to, departDate, returnDate, travelers } = body;

    if (!from || !to || !departDate || !returnDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GROQ_API_KEY not configured.' }, { status: 500 });
    }

    const groq = new Groq({ apiKey });
    const prompt = buildPrompt({ from, to, departDate, returnDate, travelers });

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt }
      ],
      model: "llama-3.1-8b-instant",
      temperature: 0.5,
      max_tokens: 1500,
      response_format: { type: "json_object" },
    });

    const text = completion.choices[0]?.message?.content || "";
    let options;
    try {
      options = JSON.parse(text);
    } catch {
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\})/);
      if (jsonMatch) options = JSON.parse(jsonMatch[1]);
      else throw new Error('AI returned invalid JSON');
    }

    return NextResponse.json({ success: true, options });
  } catch (error) {
    console.error('[/api/transport] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
