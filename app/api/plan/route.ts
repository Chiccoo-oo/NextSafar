import Groq from 'groq-sdk';

const SYSTEM_PROMPT = `You are an expert Indian travel planner AI with deep knowledge of:
- All Indian cities, towns, tourist destinations
- Real airlines (IndiGo, Air India, Vistara, SpiceJet, GoFirst, Air India Express)
- Real Indian train names, numbers, classes and fares (Rajdhani, Shatabdi, Vande Bharat, Duronto, Jan Shatabdi, Humsafar, Garib Rath, etc.)
- Real bus operators (KSRTC, MSRTC, Paulo Travels, SRS Travels, Orange Travels, RedBus, VRL, Parveen Travels, etc.)
- Real hotels, homestays, resorts at every budget level
- Real restaurants, cafés, street food stalls with accurate descriptions and prices
- Real attractions, entry fees, timings, insider tips
- Indian geography, culture, languages, customs, festivals

You MUST respond ONLY with valid JSON matching the schema exactly. No markdown, no explanation, just JSON.
All prices in Indian Rupees (₹). All times in 12-hour format (e.g. "06:30 AM").
Be extremely specific: use REAL place names, REAL restaurant names, REAL train numbers, REAL airline codes.
`;

function buildPrompt(params: {
  from: string; to: string; departDate: string; returnDate: string;
  budget: number; travelers: number; interests: string[]; travelClass: string; days: number;
  selectedTransport: string;
}) {
  return `Plan a complete ${params.days}-day trip from ${params.from} to ${params.to}.

Trip details:
- Departure: ${params.departDate}
- Return: ${params.returnDate}  
- Duration: ${params.days} days
- Travelers: ${params.travelers} people
- Budget per person: ₹${params.budget.toLocaleString('en-IN')}
- Total budget: ₹${(params.budget * params.travelers).toLocaleString('en-IN')}
- Travel class preference: ${params.travelClass}
- Interests: ${params.interests.length > 0 ? params.interests.join(', ') : 'general sightseeing, food, culture'}
- Selected Transport: ${params.selectedTransport}

Return ONLY this JSON structure (no markdown, no explanation):
{
  "destination": {
    "name": "full destination name",
    "tagline": "one catchy line describing it",
    "weather": "expected weather during travel dates with temperature range",
    "bestAreas": ["area1", "area2", "area3"],
    "localLanguage": "primary local language",
    "currency": "INR",
    "timezone": "IST (UTC+5:30)",
    "emergencyNumbers": { "police": "100", "ambulance": "108", "tourist_helpline": "1800-111-363" }
  },
  "hotels": [
    {
      "name": "real hotel name",
      "category": "Budget/Mid-range/Luxury etc",
      "area": "neighbourhood/area",
      "pricePerNight": 0,
      "totalCost": 0,
      "rating": 4.2,
      "highlights": ["feature1", "feature2"],
      "bookingTip": "tip for booking",
      "icon": "emoji"
    }
  ],
  "cafes": [
    {
      "name": "real café/restaurant name",
      "area": "neighbourhood",
      "type": "Café/Restaurant/Street Food/Fine Dining",
      "specialty": "what they are known for",
      "mustTry": ["dish1", "dish2"],
      "priceRange": "₹XXX–₹YYY per person",
      "rating": 4.5,
      "hours": "opening hours",
      "tip": "insider tip"
    }
  ],
  "itinerary": [
    {
      "day": 1,
      "theme": "day theme",
      "emoji": "relevant emoji",
      "color": "hex color code",
      "highlight": "one-line summary of the day",
      "activities": [
        {
          "time": "HH:MM AM/PM",
          "emoji": "activity emoji",
          "title": "activity title",
          "location": "specific place name + area",
          "description": "2-3 sentences describing what to do/see/eat",
          "cost": 0,
          "costNote": "what cost covers",
          "duration": "X hours/min",
          "tips": "important insider tip or warning",
          "type": "travel/cafe/meal/attraction/adventure/shopping/leisure/wellness/nightlife/culture",
          "highlight": true or false
        }
      ]
    }
  ],
  "budget": {
    "transport": { "amount": 0, "note": "breakdown" },
    "accommodation": { "amount": 0, "note": "breakdown" },
    "food": { "amount": 0, "note": "breakdown" },
    "activities": { "amount": 0, "note": "breakdown" },
    "shopping": { "amount": 0, "note": "breakdown" },
    "localTransport": { "amount": 0, "note": "breakdown" },
    "miscellaneous": { "amount": 0, "note": "breakdown" },
    "totalEstimate": 0,
    "perPerson": 0,
    "perDay": 0,
    "savingTips": ["tip1", "tip2", "tip3", "tip4", "tip5"]
  },
  "localTransport": {
    "options": ["option1 with price", "option2 with price"],
    "apps": ["Ola", "Uber", "local apps"],
    "tips": ["tip1", "tip2"]
  },
  "essentials": {
    "carry": ["item1", "item2"],
    "avoid": ["thing to avoid 1"],
    "bestTime": "best time to visit and why",
    "localCuisine": ["dish1", "dish2", "dish3"],
    "shopping": ["what to buy 1", "what to buy 2"]
  }
}

IMPORTANT RULES:
1. Generate EXACTLY ${params.days} days in the itinerary array (day 1 to day ${params.days})
2. Each day MUST have 8-10 activities spanning from ~6 AM to ~11 PM
3. Day 1: arrival day activities after landing/arriving
4. Day ${params.days}: morning activities + checkout + departure
5. Use REAL place names, REAL restaurant names that exist at ${params.to}
6. Prices must be realistic for ${params.to} in current year
7. All pricePerPerson values × ${params.travelers} = totalPrice
8. Budget totals must use ${params.travelers} travelers
9. Hotels totalCost = pricePerNight × ${params.days - 1} nights
10. You MUST provide exactly 6 hotels: 2 'Budget', 2 'Mid-range', and 2 'Luxury'. Use exactly these strings in the "category" field.
11. CRITICAL: The totalEstimate MUST be STRICTLY WITHIN or CLOSE TO the total budget of ₹${(params.budget * params.travelers).toLocaleString('en-IN')}.
12. If the budget is low, prioritize budget homestays/hostels and street food. Do not suggest luxury options for the itinerary if the budget doesn't allow it.
13. Generate 6 hotels (as specified above), and 8+ cafes.
14. CRITICAL: DO NOT use an airplane emoji (✈️) for taxi rides or local transport to/from the airport. Use a car (🚕) or taxi (🚖) emoji instead. Flights are already handled.
`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { from, to, departDate, returnDate, budget, travelers, interests, travelClass, selectedTransport } = body;

    // Validate
    if (!from || !to || !departDate || !returnDate) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return Response.json({ error: 'GROQ_API_KEY not configured. Get your free key at console.groq.com' }, { status: 500 });
    }

    const days = Math.max(1, Math.round((new Date(returnDate).getTime() - new Date(departDate).getTime()) / 86400000));

    const groq = new Groq({ apiKey });

    const prompt = buildPrompt({ from, to, departDate, returnDate, budget, travelers, interests: interests || [], travelClass: travelClass || 'economy', days, selectedTransport: selectedTransport || 'Not specified' });

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT
        },
        {
          role: "user",
          content: prompt
        }
      ],
      model: "llama-3.1-8b-instant",
      temperature: 0.7,
      max_tokens: 4000,
      response_format: { type: "json_object" },
    });

    const text = completion.choices[0]?.message?.content || "";

    // Parse and validate JSON
    let planData;
    try {
      planData = JSON.parse(text);
    } catch {
      // Try to extract JSON if wrapped in markdown
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\})/);
      if (jsonMatch) {
        planData = JSON.parse(jsonMatch[1]);
      } else {
        throw new Error('AI returned invalid JSON');
      }
    }

    return Response.json({ success: true, plan: planData, days });

  } catch (error) {
    console.error('[/api/plan] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return Response.json({ error: message }, { status: 500 });
  }
}
