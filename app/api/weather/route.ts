// Open-Meteo — completely free, no API key needed
// Geocoding API to convert city name → lat/lon
// Weather API to get forecast

interface GeoResult {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
}

const WMO_CODES: Record<number, { label: string; emoji: string }> = {
  0:  { label: 'Clear sky', emoji: '☀️' },
  1:  { label: 'Mainly clear', emoji: '🌤️' },
  2:  { label: 'Partly cloudy', emoji: '⛅' },
  3:  { label: 'Overcast', emoji: '☁️' },
  45: { label: 'Foggy', emoji: '🌫️' },
  48: { label: 'Icy fog', emoji: '🌫️' },
  51: { label: 'Light drizzle', emoji: '🌦️' },
  53: { label: 'Moderate drizzle', emoji: '🌦️' },
  55: { label: 'Heavy drizzle', emoji: '🌧️' },
  61: { label: 'Slight rain', emoji: '🌧️' },
  63: { label: 'Moderate rain', emoji: '🌧️' },
  65: { label: 'Heavy rain', emoji: '🌧️' },
  71: { label: 'Slight snow', emoji: '🌨️' },
  73: { label: 'Moderate snow', emoji: '❄️' },
  75: { label: 'Heavy snow', emoji: '❄️' },
  80: { label: 'Slight showers', emoji: '🌦️' },
  81: { label: 'Moderate showers', emoji: '🌧️' },
  82: { label: 'Violent showers', emoji: '⛈️' },
  95: { label: 'Thunderstorm', emoji: '⛈️' },
  99: { label: 'Thunderstorm with hail', emoji: '⛈️' },
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get('city');
  const startDate = searchParams.get('start');
  const endDate = searchParams.get('end');

  if (!city) {
    return Response.json({ error: 'city is required' }, { status: 400 });
  }

  try {
    // Step 1: Geocode the city
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
      { next: { revalidate: 3600 } }
    );
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      return Response.json({ error: 'City not found', city }, { status: 404 });
    }

    const location: GeoResult = geoData.results[0];
    const { latitude, longitude } = location;

    // Step 2: Get weather forecast
    const today = new Date();
    const futureLimit = new Date();
    futureLimit.setDate(today.getDate() + 16); // Open-Meteo gives 16-day forecast

    const forecastStart = startDate && new Date(startDate) > today ? startDate : today.toISOString().split('T')[0];
    const forecastEnd = endDate || futureLimit.toISOString().split('T')[0];

    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode,windspeed_10m_max&timezone=Asia%2FKolkata&start_date=${forecastStart}&end_date=${forecastEnd}`,
      { next: { revalidate: 1800 } }
    );
    const weatherData = await weatherRes.json();

    if (!weatherData.daily) {
      return Response.json({ error: 'Weather data unavailable', location }, { status: 500 });
    }

    const { daily } = weatherData;
    const days = daily.time.map((date: string, i: number) => {
      const code = daily.weathercode[i] ?? 0;
      const wmo = WMO_CODES[code] ?? { label: 'Unknown', emoji: '🌡️' };
      return {
        date,
        maxTemp: Math.round(daily.temperature_2m_max[i]),
        minTemp: Math.round(daily.temperature_2m_min[i]),
        precipitation: daily.precipitation_sum[i]?.toFixed(1) ?? '0.0',
        windspeed: Math.round(daily.windspeed_10m_max[i] ?? 0),
        condition: wmo.label,
        emoji: wmo.emoji,
      };
    });

    // Summary stats
    const avgMax = Math.round(days.reduce((s: number, d: { maxTemp: number }) => s + d.maxTemp, 0) / days.length);
    const avgMin = Math.round(days.reduce((s: number, d: { minTemp: number }) => s + d.minTemp, 0) / days.length);
    const rainyDays = days.filter((d: { precipitation: string }) => parseFloat(d.precipitation) > 2).length;

    return Response.json({
      location: {
        name: location.name,
        country: location.country,
        region: location.admin1,
        latitude,
        longitude,
      },
      summary: {
        avgMax,
        avgMin,
        rainyDays,
        totalDays: days.length,
        recommendation: rainyDays > days.length / 2
          ? 'Carry a raincoat and waterproof footwear'
          : avgMax > 35
          ? 'Stay hydrated, carry sunscreen, avoid midday outdoor activity'
          : avgMax < 15
          ? 'Pack warm layers, a windcheater, and thermal innerwear'
          : 'Pleasant weather — light cottons recommended',
      },
      days,
    });

  } catch (error) {
    console.error('[/api/weather] Error:', error);
    return Response.json({ error: 'Failed to fetch weather data' }, { status: 500 });
  }
}
