'use client';

import React, { useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import {
  Plane, Train, Bus, MapPin, Calendar, DollarSign, Sparkles,
  Clock, Star, ChevronRight, ArrowRight, Globe,
  Sun, Moon, Coffee, AlertCircle, TrendingUp, Users,
  Navigation, Hotel, Flame, Info, ChevronDown, ChevronUp,
  Luggage, Ticket, CloudRain, Wind, Thermometer, RefreshCw,
  CheckCircle, XCircle, Zap, ShoppingBag, Heart, Camera,
  Utensils, Landmark, Music, Waves, Mountain, Car,
  Share2, Copy, Link as LinkIcon
} from 'lucide-react';

const DynamicMap = dynamic(() => import('../components/Map'), { 
  ssr: false, 
  loading: () => <div className="w-full h-full bg-slate-800 animate-pulse rounded-xl flex items-center justify-center"><MapPin className="text-slate-500 w-8 h-8" /></div> 
});

// ─── Types ────────────────────────────────────────────────────────────────────
interface TripData {
  from: string; to: string; departDate: string; returnDate: string;
  budget: number; travelers: number; interests: string[]; travelClass: string;
}

interface WeatherDay {
  date: string; maxTemp: number; minTemp: number;
  precipitation: string; windspeed: number; condition: string; emoji: string;
}

interface WeatherData {
  location: { name: string; country: string; region?: string };
  summary: { avgMax: number; avgMin: number; rainyDays: number; totalDays: number; recommendation: string };
  days: WeatherDay[];
}

interface TravelPlan {
  destination: {
    name: string; tagline: string; weather: string;
    bestAreas: string[]; localLanguage: string; emergencyNumbers: Record<string, string>;
  };
  flights: FlightOption[];
  trains: TrainOption[];
  buses: BusOption[];
  hotels: HotelOption[];
  cafes: CafeOption[];
  itinerary: ItineraryDay[];
  budget: BudgetData;
  localTransport: { options: string[]; apps: string[]; tips: string[] };
  essentials: { carry: string[]; avoid: string[]; bestTime: string; localCuisine: string[]; shopping: string[] };
}

interface FlightOption {
  airline: string; flightNo: string; aircraft: string;
  departure: { time: string; airport: string; code: string; city: string };
  arrival: { time: string; airport: string; code: string; city: string };
  duration: string; stops: string; pricePerPerson: number; totalPrice: number;
  baggage: string; amenities: string[]; bookingNote: string;
}

interface TrainOption {
  name: string; number: string; type: string;
  departure: { time: string; station: string; city: string };
  arrival: { time: string; station: string; city: string };
  duration: string; runsOn: string;
  classes: { name: string; pricePerPerson: number; totalPrice: number }[];
  amenities: string[]; tip: string;
}

interface BusOption {
  operator: string; type: string;
  departure: { time: string; point: string };
  arrival: { time: string; point: string };
  duration: string; pricePerPerson: number; totalPrice: number;
  seatType: string; amenities: string[]; cancellation: string; rating: number;
}

interface HotelOption {
  name: string; category: string; area: string;
  pricePerNight: number; totalCost: number; rating: number;
  highlights: string[]; bookingTip: string; icon: string;
}

interface CafeOption {
  name: string; area: string; type: string; specialty: string;
  mustTry: string[]; priceRange: string; rating: number; hours: string; tip: string;
}

interface Activity {
  time: string; emoji: string; title: string; location: string;
  description: string; cost: number; costNote: string; duration: string;
  tips: string; type: string; highlight: boolean;
}

interface ItineraryDay {
  day: number; theme: string; emoji: string; color: string;
  highlight: string; activities: Activity[];
}

interface BudgetData {
  transport: { amount: number; note: string };
  accommodation: { amount: number; note: string };
  food: { amount: number; note: string };
  activities: { amount: number; note: string };
  shopping: { amount: number; note: string };
  localTransport: { amount: number; note: string };
  miscellaneous: { amount: number; note: string };
  totalEstimate: number; perPerson: number; perDay: number;
  savingTips: string[];
}

// ─── Utils ────────────────────────────────────────────────────────────────────
const fmt = (n: number) => {
  if (n >= 10_000_000) return `₹${(n / 10_000_000).toFixed(1)}Cr`;
  if (n >= 100_000) return `₹${(n / 100_000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(0)}K`;
  return `₹${Math.round(n)}`;
};

const getDays = (s: string, e: string) =>
  !s || !e ? 0 : Math.max(1, Math.round((new Date(e).getTime() - new Date(s).getTime()) / 86400000));

const TYPE_META: Record<string, { color: string; label: string; Icon: React.ElementType }> = {
  travel:     { color: '#818cf8', label: 'Transit',    Icon: Plane },
  stay:       { color: '#38bdf8', label: 'Stay',       Icon: Hotel },
  cafe:       { color: '#f59e0b', label: 'Café',       Icon: Coffee },
  meal:       { color: '#10b981', label: 'Meal',       Icon: Utensils },
  attraction: { color: '#38bdf8', label: 'Attraction', Icon: Landmark },
  adventure:  { color: '#f472b6', label: 'Adventure',  Icon: Zap },
  shopping:   { color: '#06b6d4', label: 'Shopping',   Icon: ShoppingBag },
  leisure:    { color: '#fb923c', label: 'Leisure',    Icon: Sun },
  wellness:   { color: '#a78bfa', label: 'Wellness',   Icon: Heart },
  nightlife:  { color: '#ec4899', label: 'Nightlife',  Icon: Moon },
  culture:    { color: '#fbbf24', label: 'Culture',    Icon: Music },
  nature:     { color: '#4ade80', label: 'Nature',     Icon: Mountain },
};

// ─── Sub-components ───────────────────────────────────────────────────────────
function Stars({ r }: { r: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className="w-3 h-3" style={{ fill: i <= Math.round(r) ? '#f59e0b' : 'transparent', color: i <= Math.round(r) ? '#f59e0b' : '#374151' }} />
      ))}
      <span className="text-xs text-amber-400 font-bold ml-1">{r}</span>
    </span>
  );
}

function TypeBadge({ type }: { type: string }) {
  const m = TYPE_META[type] ?? { color: '#94a3b8', label: type, Icon: Info };
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
      style={{ background: `${m.color}18`, color: m.color, border: `1px solid ${m.color}40` }}>
      {m.label}
    </span>
  );
}

function LoadingPulse({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 rounded-full border-4 border-sky-500/20" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-sky-400 animate-spin" />
        <div className="absolute inset-3 rounded-full border-4 border-transparent border-t-violet-400 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
        <Sparkles className="absolute inset-0 m-auto w-6 h-6 text-sky-400 animate-pulse" />
      </div>
      <div className="text-center">
        <div className="text-white font-semibold mb-1">{label}</div>
        <div className="loading-dots flex gap-2 justify-center"><span /><span /><span /></div>
      </div>
    </div>
  );
}

function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  const isApiKey = message.includes('GEMINI_API_KEY');
  return (
    <div className="glass-card p-6 border border-rose-500/30" style={{ background: 'rgba(244,63,94,0.05)' }}>
      <div className="flex items-start gap-3 mb-4">
        <XCircle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
        <div>
          <div className="font-bold text-white mb-1">{isApiKey ? '🔑 API Key Required' : '⚠️ Something went wrong'}</div>
          <div className="text-sm text-slate-300">{message}</div>
        </div>
      </div>
      {isApiKey && (
        <div className="p-4 rounded-xl mb-4" style={{ background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.25)' }}>
          <div className="text-sm font-semibold text-sky-400 mb-2">Get your FREE Gemini API key:</div>
          <ol className="space-y-1 text-xs text-slate-300">
            <li>1. Go to <span className="text-sky-400 font-mono">aistudio.google.com/app/apikey</span></li>
            <li>2. Click "Create API key" (free, no credit card)</li>
            <li>3. Copy the key</li>
            <li>4. Add to <span className="text-sky-400 font-mono">.env.local</span>:</li>
          </ol>
          <div className="mt-2 px-3 py-2 rounded-lg font-mono text-xs text-emerald-400" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)' }}>
            GEMINI_API_KEY=your_key_here
          </div>
          <div className="text-xs text-slate-400 mt-2">Then restart the dev server (Ctrl+C → npm run dev)</div>
        </div>
      )}
      <button onClick={onRetry} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all" style={{ background: 'rgba(56,189,248,0.15)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.3)' }}>
        <RefreshCw className="w-4 h-4" /> Try Again
      </button>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function TravelDashboard() {
  const [trip, setTrip] = useState<TripData>({
    from: '', to: '', departDate: '', returnDate: '',
    budget: 40000, travelers: 2, interests: [], travelClass: 'economy',
  });
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'form' | 'transport' | 'plan'>('form');
  const [transportOptions, setTransportOptions] = useState<{ flights?: any[], trains?: any[], buses?: any[] } | null>(null);
  const [selectedTransport, setSelectedTransport] = useState<string>('');
  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [days, setDays] = useState(0);
  const [activeTab, setActiveTab] = useState<'itinerary' | 'flights' | 'trains' | 'buses' | 'hotels' | 'cafes' | 'budget' | 'weather' | 'map'>('itinerary');
  const [expandedDay, setExpandedDay] = useState<number | null>(1);
  const [hotelTab, setHotelTab] = useState<'All' | 'Budget' | 'Mid-range' | 'Luxury'>('All');
  const [heroImage, setHeroImage] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const planId = params.get('planId');
      if (planId) {
        loadSharedPlan(planId);
      }
    }
  }, []);

  const loadSharedPlan = async (id: string) => {
    setLoading(true);
    setLoadingStep('📥 Loading shared plan...');
    try {
      const res = await fetch(`/api/share?id=${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load plan');
      
      setPlan(data.plan);
      setTrip(data.trip);
      setDays(data.days);
      setHeroImage(data.heroImage || null);
      if (data.trip?.to) {
        fetchWeather(data.trip.to, data.trip.departDate, data.trip.returnDate);
      }
      setShareUrl(window.location.href);
      setActiveTab('itinerary');
      setExpandedDay(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shared plan');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!plan) return;
    setSharing(true);
    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, trip, days, heroImage })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      const url = `${window.location.origin}${window.location.pathname}?planId=${data.id}`;
      setShareUrl(url);
      navigator.clipboard.writeText(url);
      alert('Link copied to clipboard! Share it with your friends.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to generate share link');
    } finally {
      setSharing(false);
    }
  };

  const interests = [
    { id: 'adventure', icon: '⚡', label: 'Adventure' },
    { id: 'culture', icon: '🏛️', label: 'Culture' },
    { id: 'food', icon: '🍜', label: 'Foodie' },
    { id: 'nature', icon: '🌿', label: 'Nature' },
    { id: 'shopping', icon: '🛍️', label: 'Shopping' },
    { id: 'wellness', icon: '🧘', label: 'Wellness' },
    { id: 'nightlife', icon: '🌙', label: 'Nightlife' },
    { id: 'photography', icon: '📸', label: 'Photography' },
    { id: 'history', icon: '📜', label: 'History' },
    { id: 'beaches', icon: '🏖️', label: 'Beaches' },
  ];

  const toggleInterest = (id: string) =>
    setTrip(p => ({ ...p, interests: p.interests.includes(id) ? p.interests.filter(x => x !== id) : [...p.interests, id] }));

  const fetchWeather = useCallback(async (city: string, start: string, end: string) => {
    try {
      const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}&start=${start}&end=${end}`);
      if (res.ok) {
        const data = await res.json();
        setWeather(data);
      }
    } catch { /* weather is optional */ }
  }, []);

  const handleGetTransport = async () => {
    if (!trip.from || !trip.to || !trip.departDate || !trip.returnDate) return;
    setLoading(true);
    setError(null);
    setPlan(null);
    setTransportOptions(null);
    setSelectedTransport('');
    setWeather(null);
    setHeroImage(null);
    setShareUrl(null);

    const tripDays = getDays(trip.departDate, trip.returnDate);
    setDays(tripDays);

    try {
      setLoadingStep('🌤️ Fetching live weather & checking routes…');
      fetchWeather(trip.to, trip.departDate, trip.returnDate);
      fetch(`/api/photos?query=${encodeURIComponent(trip.to)}`).then(r => r.json()).then(data => {
        if (data.url) setHeroImage(data.url);
      }).catch(() => {});

      const res = await fetch('/api/transport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...trip }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Failed to fetch transport options');

      setTransportOptions(data.options);
      setStep('transport');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  };

  const handleGeneratePlan = async () => {
    setLoading(true);
    setError(null);

    try {
      setLoadingStep('🤖 AI agent generating full itinerary & hotels…');
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...trip, selectedTransport: selectedTransport || 'Will arrange own transport' }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Failed to generate plan');

      setLoadingStep('✨ Finalizing your personalized plan…');
      await new Promise(r => setTimeout(r, 400));

      const mergedPlan = {
        ...data.plan,
        flights: transportOptions?.flights || [],
        trains: transportOptions?.trains || [],
        buses: transportOptions?.buses || []
      };

      setPlan(mergedPlan);
      setDays(data.days ?? days);
      setActiveTab('itinerary');
      setExpandedDay(1);
      setStep('plan');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  };

  const totalBudget = trip.budget * trip.travelers;
  const tripDays = getDays(trip.departDate, trip.returnDate);

  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden">
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet" />
      <div className="starfield" /><div className="ambient-orb-1" /><div className="ambient-orb-2" /><div className="ambient-orb-3" />

      <div className="relative z-10 min-h-screen">
        {/* HEADER */}
        <header className="sticky top-0 z-50 border-b border-white/5 backdrop-blur-xl bg-background/80">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-sky-400 to-violet-500 rounded-xl blur-md opacity-60" />
                <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-violet-500 flex items-center justify-center">
                  <Globe className="w-5 h-5 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">TravelAI</h1>
                <p className="text-xs text-slate-400 hidden sm:block">Powered by Gemini AI + Live Weather</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-medium">✦ AI Powered · 100% Free</span>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 md:px-6 py-8 space-y-8">
          {/* FORM */}
          <div>
            <div className="text-center mb-6">
              <h2 className="text-4xl md:text-5xl font-black mb-2"
                style={{ background: 'linear-gradient(135deg,#38bdf8,#818cf8 50%,#f472b6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Plan Your Perfect Trip
              </h2>
              <p className="text-slate-400">Real AI · Live Weather · Accurate Cafés · Trains · Buses · Full Itinerary</p>
            </div>

            <div className="glass-card p-5 md:p-7">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                <div>
                  <div className="section-label">📍 From (City)</div>
                  <div className="relative">
                    <Navigation className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400/50 pointer-events-none" />
                    <input id="from" type="text" value={trip.from} onChange={e => setTrip(p => ({ ...p, from: e.target.value }))} placeholder="Mumbai, Delhi, Pune…" className="trip-input pl-10" />
                  </div>
                </div>
                <div>
                  <div className="section-label">🌍 To (Destination)</div>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-violet-400/50 pointer-events-none" />
                    <input id="to" type="text" value={trip.to} onChange={e => setTrip(p => ({ ...p, to: e.target.value }))} placeholder="Goa, Manali, Jaipur, Hampi…" className="trip-input pl-10" />
                  </div>
                </div>
                <div>
                  <div className="section-label">🗓️ Departure Date</div>
                  <input id="depart" type="date" value={trip.departDate} onChange={e => setTrip(p => ({ ...p, departDate: e.target.value }))} className="trip-input" />
                </div>
                <div>
                  <div className="section-label">🔄 Return Date</div>
                  <input id="return" type="date" value={trip.returnDate} onChange={e => setTrip(p => ({ ...p, returnDate: e.target.value }))} className="trip-input" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
                {/* Budget */}
                <div>
                  <div className="section-label">💰 Budget Per Person</div>
                  <div className="text-center py-3 rounded-xl mb-3" style={{ background: 'linear-gradient(135deg,rgba(56,189,248,0.1),rgba(129,140,248,0.1))', border: '1px solid rgba(56,189,248,0.2)' }}>
                    <div className="text-2xl font-black" style={{ background: 'linear-gradient(90deg,#38bdf8,#818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{fmt(trip.budget)}</div>
                    <div className="text-[10px] text-slate-400">Total: {fmt(totalBudget)}</div>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                    <input type="number" min="500" step="500" value={trip.budget || ''} onChange={e => setTrip(p => ({ ...p, budget: parseInt(e.target.value) || 0 }))} className="trip-input pl-8 w-full font-bold" placeholder="e.g. 15000" />
                  </div>
                </div>

                {/* Travelers + Class */}
                <div>
                  <div className="section-label">👥 Number of Travelers</div>
                  <div className="flex gap-2 flex-wrap mb-4">
                    {[1,2,3,4,5,6].map(n => (
                      <button key={n} onClick={() => setTrip(p => ({ ...p, travelers: n }))}
                        className="w-11 h-11 rounded-xl font-bold text-sm transition-all"
                        style={{ background: trip.travelers === n ? 'linear-gradient(135deg,#38bdf8,#818cf8)' : 'rgba(30,36,54,0.8)', color: trip.travelers === n ? '#080b14' : '#94a3b8', border: `1px solid ${trip.travelers === n ? 'transparent' : 'rgba(56,189,248,0.15)'}` }}>
                        {n}
                      </button>
                    ))}
                  </div>
                  <div className="section-label">✈️ Travel Class</div>
                  <div className="flex gap-2">
                    {['economy', 'business'].map(c => (
                      <button key={c} onClick={() => setTrip(p => ({ ...p, travelClass: c }))}
                        className="flex-1 py-2 rounded-xl text-xs font-semibold capitalize transition-all"
                        style={{ background: trip.travelClass === c ? 'linear-gradient(135deg,#38bdf8,#818cf8)' : 'rgba(30,36,54,0.8)', color: trip.travelClass === c ? '#080b14' : '#94a3b8', border: `1px solid ${trip.travelClass === c ? 'transparent' : 'rgba(56,189,248,0.15)'}` }}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interests */}
                <div>
                  <div className="section-label">❤️ Your Interests</div>
                  <div className="flex flex-wrap gap-1.5">
                    {interests.map(opt => (
                      <button key={opt.id} onClick={() => toggleInterest(opt.id)}
                        className={`tag tag-sky text-xs ${trip.interests.includes(opt.id) ? 'active' : ''}`}>
                        {opt.icon} {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Trip summary bar */}
              {tripDays > 0 && trip.from && trip.to && (
                <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl mb-4" style={{ background: 'rgba(56,189,248,0.05)', border: '1px solid rgba(56,189,248,0.15)' }}>
                  <span className="text-sm"><span className="text-white font-bold">{trip.from}</span> <ArrowRight className="w-3 h-3 inline text-slate-500 mx-1" /> <span className="text-violet-400 font-bold">{trip.to}</span></span>
                  <div className="h-3 w-px bg-white/10" />
                  <span className="text-sm text-slate-300"><Clock className="w-3 h-3 inline mr-1 text-sky-400" />{tripDays} days</span>
                  <div className="h-3 w-px bg-white/10" />
                  <span className="text-sm text-slate-300"><Users className="w-3 h-3 inline mr-1 text-violet-400" />{trip.travelers} travelers</span>
                  <div className="h-3 w-px bg-white/10" />
                  <span className="text-sm text-emerald-400 font-bold">{fmt(totalBudget)} total budget</span>
                </div>
              )}

              {step === 'form' && (
                <button id="plan-btn" onClick={handleGetTransport}
                  disabled={loading || !trip.from || !trip.to || !trip.departDate || !trip.returnDate}
                  className="glow-btn w-full flex items-center justify-center gap-3 text-lg">
                  {loading
                    ? <><div className="loading-dots flex gap-2"><span /><span /><span /></div><span>{loadingStep}</span></>
                    : <><Sparkles className="w-5 h-5" /><span>✦ Get Transport Options</span><ChevronRight className="w-5 h-5" /></>}
                </button>
              )}
              {loading && <div className="mt-3 progress-bar"><div className="progress-bar-fill" /></div>}
            </div>
          </div>

          {/* TRANSPORT STEP */}
          {step === 'transport' && transportOptions && !loading && (
            <div className="glass-card p-6 space-y-6 max-w-3xl mx-auto">
              <h2 className="text-2xl font-black text-white mb-2">How would you like to travel?</h2>
              <p className="text-slate-400 mb-6">Select your preferred mode of transport, and we'll generate the rest of your itinerary around it.</p>
              
              <div className="space-y-3">
                {transportOptions.flights && transportOptions.flights.length > 0 && (
                  <button onClick={() => setSelectedTransport(`Flight: ${transportOptions.flights[0].airline} ${transportOptions.flights[0].flightNo}`)} 
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between ${selectedTransport.includes('Flight') ? 'bg-sky-500/20 border-sky-500 text-sky-100' : 'bg-white/5 border-white/10 hover:border-sky-500/50 text-slate-300'}`}>
                    <div className="flex items-center gap-3"><Plane className="w-5 h-5 text-sky-400" /><div><div className="font-bold">Flights available</div><div className="text-xs opacity-70">From {fmt(transportOptions.flights[0].pricePerPerson)}/person</div></div></div>
                    {selectedTransport.includes('Flight') && <div className="w-3 h-3 rounded-full bg-sky-400" />}
                  </button>
                )}
                {transportOptions.trains && transportOptions.trains.length > 0 && (
                  <button onClick={() => setSelectedTransport(`Train: ${transportOptions.trains[0].name} (${transportOptions.trains[0].number})`)} 
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between ${selectedTransport.includes('Train') ? 'bg-violet-500/20 border-violet-500 text-violet-100' : 'bg-white/5 border-white/10 hover:border-violet-500/50 text-slate-300'}`}>
                    <div className="flex items-center gap-3"><Train className="w-5 h-5 text-violet-400" /><div><div className="font-bold">Trains available</div><div className="text-xs opacity-70">From {fmt(transportOptions.trains[0].classes?.[0]?.pricePerPerson ?? 0)}/person</div></div></div>
                    {selectedTransport.includes('Train') && <div className="w-3 h-3 rounded-full bg-violet-400" />}
                  </button>
                )}
                {transportOptions.buses && transportOptions.buses.length > 0 && (
                  <button onClick={() => setSelectedTransport(`Bus: ${transportOptions.buses[0].operator}`)} 
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between ${selectedTransport.includes('Bus') ? 'bg-emerald-500/20 border-emerald-500 text-emerald-100' : 'bg-white/5 border-white/10 hover:border-emerald-500/50 text-slate-300'}`}>
                    <div className="flex items-center gap-3"><Bus className="w-5 h-5 text-emerald-400" /><div><div className="font-bold">Buses available</div><div className="text-xs opacity-70">From {fmt(transportOptions.buses[0].pricePerPerson)}/person</div></div></div>
                    {selectedTransport.includes('Bus') && <div className="w-3 h-3 rounded-full bg-emerald-400" />}
                  </button>
                )}
                <button onClick={() => setSelectedTransport('Will arrange own transport')} 
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between ${selectedTransport === 'Will arrange own transport' ? 'bg-slate-500/20 border-slate-500 text-slate-100' : 'bg-white/5 border-white/10 hover:border-slate-500/50 text-slate-300'}`}>
                  <div className="flex items-center gap-3"><Navigation className="w-5 h-5 text-slate-400" /><div><div className="font-bold">I'll arrange my own transport</div><div className="text-xs opacity-70">Generate itinerary only</div></div></div>
                  {selectedTransport === 'Will arrange own transport' && <div className="w-3 h-3 rounded-full bg-slate-400" />}
                </button>
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep('form')} className="px-5 py-3 rounded-xl border border-white/10 text-white font-bold hover:bg-white/5 transition-all">Back</button>
                <button onClick={handleGeneratePlan} disabled={!selectedTransport} className="glow-btn flex-1 flex items-center justify-center gap-2 text-lg">
                  <Sparkles className="w-5 h-5" /> Generate Full Itinerary
                </button>
              </div>
            </div>
          )}

          {/* LOADING STATE */}
          {loading && <LoadingPulse label={loadingStep || 'AI agent is working…'} />}

          {/* ERROR STATE */}
          {error && !loading && <ErrorCard message={error} onRetry={() => step === 'form' ? handleGetTransport() : handleGeneratePlan()} />}

          {/* RESULTS */}
          {step === 'plan' && plan && !loading && (
            <div className="result-section space-y-6">
              <div className="flex justify-between items-center gap-4 flex-wrap">
                <h2 className="text-2xl font-black text-white">Your Trip Plan</h2>
                <div className="flex gap-2">
                  <button onClick={handleShare} disabled={sharing} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-500/20 text-violet-300 border border-violet-500/30 hover:bg-violet-500/30 transition-all font-semibold text-sm">
                    {sharing ? <div className="loading-dots flex gap-2"><span /><span /><span /></div> : <><Share2 className="w-4 h-4" /> Share Plan</>}
                  </button>
                  {shareUrl && (
                     <button onClick={() => { navigator.clipboard.writeText(shareUrl); alert('Copied!'); }} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-500/30 hover:bg-sky-500/30 transition-all font-semibold text-sm">
                       <Copy className="w-4 h-4" /> Copy Link
                     </button>
                  )}
                </div>
              </div>

              {/* Destination hero */}
              <div className="glass-card overflow-hidden relative">
                {heroImage && <div className="absolute inset-0 bg-cover bg-center opacity-50 mix-blend-screen" style={{ backgroundImage: `url(${heroImage})` }} />}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 to-slate-900/30" />
                <div className="relative p-5 md:p-7 z-10">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="text-3xl font-black text-white mb-1">{plan.destination.name}</div>
                    <div className="text-slate-400 mb-3 text-sm italic">"{plan.destination.tagline}"</div>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {plan.destination.bestAreas?.map((a, i) => (
                        <span key={i} className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(56,189,248,0.1)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.2)' }}>📍 {a}</span>
                      ))}
                    </div>
                    <div className="text-xs text-slate-400"><span className="text-sky-400 font-semibold">Language: </span>{plan.destination.localLanguage}</div>
                  </div>

                  {/* Weather summary */}
                  {weather && (
                    <div className="glass-card p-4 min-w-48" style={{ background: 'rgba(56,189,248,0.04)' }}>
                      <div className="flex items-center gap-2 mb-2">
                        <Sun className="w-4 h-4 text-amber-400" />
                        <span className="text-xs font-bold text-white">Live Weather — {weather.location.name}</span>
                      </div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-3xl">{weather.days[0]?.emoji ?? '🌡️'}</span>
                        <div>
                          <div className="text-white font-bold">{weather.summary.avgMax}° / {weather.summary.avgMin}°C avg</div>
                          <div className="text-xs text-slate-400">{weather.days[0]?.condition}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <CloudRain className="w-3 h-3 text-sky-400" />{weather.summary.rainyDays} rainy day{weather.summary.rainyDays !== 1 ? 's' : ''} expected
                      </div>
                      <div className="text-xs mt-2 p-2 rounded-lg" style={{ background: 'rgba(245,158,11,0.08)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.2)' }}>
                        💡 {weather.summary.recommendation}
                      </div>
                    </div>
                  )}
                </div>

                {/* Weather day strip */}
                {weather && weather.days.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-white/5 overflow-x-auto">
                    <div className="flex gap-2 pb-1" style={{ minWidth: 'max-content' }}>
                      {weather.days.map((d, i) => (
                        <div key={i} className="flex flex-col items-center gap-1 px-3 py-2 rounded-xl shrink-0" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                          <div className="text-[10px] text-slate-400">{new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
                          <div className="text-xl">{d.emoji}</div>
                          <div className="text-xs font-bold text-white">{d.maxTemp}°</div>
                          <div className="text-[10px] text-slate-500">{d.minTemp}°</div>
                          {parseFloat(d.precipitation) > 2 && <CloudRain className="w-3 h-3 text-sky-400" />}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Duration', value: `${days} Days`, emoji: '📅', c: '#38bdf8' },
                  { label: 'Travelers', value: `${trip.travelers} People`, emoji: '👥', c: '#818cf8' },
                  { label: 'Est. Total', value: fmt(plan.budget?.totalEstimate ?? totalBudget), emoji: '💰', c: '#10b981' },
                  { label: 'Activities/Day', value: `${plan.itinerary?.[0]?.activities?.length ?? 8}+`, emoji: '⚡', c: '#f472b6' },
                ].map((s, i) => (
                  <div key={i} className="glass-card p-4 text-center">
                    <div className="text-2xl mb-1">{s.emoji}</div>
                    <div className="text-xl font-bold text-white">{s.value}</div>
                    <div className="text-xs text-slate-400">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* TABS */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {[
                  { id: 'itinerary', label: `📅 ${days}-Day Itinerary` },
                  { id: 'flights', label: `✈️ Flights (${plan.flights?.length ?? 0})` },
                  { id: 'trains', label: `🚆 Trains (${plan.trains?.length ?? 0})` },
                  { id: 'buses', label: `🚌 Buses (${plan.buses?.length ?? 0})` },
                  { id: 'hotels', label: `🏨 Hotels (${plan.hotels?.length ?? 0})` },
                  { id: 'cafes', label: `☕ Cafés (${plan.cafes?.length ?? 0})` },
                  { id: 'budget', label: '💰 Budget' },
                  ...(weather ? [{ id: 'map', label: '🗺️ Map' }] : []),
                  ...(weather ? [{ id: 'weather', label: '🌤️ Weather' }] : []),
                ].map(tab => (
                  <button key={tab.id} id={`tab-${tab.id}`} onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`result-tab whitespace-nowrap ${activeTab === tab.id ? 'active' : ''}`}>
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* ══ ITINERARY ══ */}
              {activeTab === 'itinerary' && (
                <div className="space-y-4">
                  {/* Essentials */}
                  {plan.essentials && (
                    <div className="glass-card p-5">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <div className="section-label mb-2">🎒 What to Carry</div>
                          <ul className="space-y-1">{plan.essentials.carry?.slice(0, 5).map((c, i) => <li key={i} className="text-xs text-slate-300 flex gap-2"><CheckCircle className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />{c}</li>)}</ul>
                        </div>
                        <div>
                          <div className="section-label mb-2">🍛 Must-Try Food</div>
                          <div className="flex flex-wrap gap-1">{plan.essentials.localCuisine?.map((c, i) => <span key={i} className="text-xs px-2 py-0.5 rounded-full tag-emerald tag">{c}</span>)}</div>
                        </div>
                        <div>
                          <div className="section-label mb-2">🛍️ What to Buy</div>
                          <div className="flex flex-wrap gap-1">{plan.essentials.shopping?.map((s, i) => <span key={i} className="text-xs px-2 py-0.5 rounded-full tag-gold tag">{s}</span>)}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Day cards */}
                  {plan.itinerary?.map((day) => (
                    <div key={day.day} className="day-card" style={{ borderColor: expandedDay === day.day ? `${day.color ?? '#38bdf8'}40` : undefined }}>
                      <button className="w-full flex items-center justify-between" onClick={() => setExpandedDay(expandedDay === day.day ? null : day.day)}>
                        <div className="flex items-center gap-4">
                          <div className="text-4xl">{day.emoji ?? '📅'}</div>
                          <div className="text-left">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xl font-black text-white">Day {day.day}</span>
                              <span className="font-bold" style={{ color: day.color ?? '#38bdf8' }}>— {day.theme}</span>
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5 italic">{day.highlight}</div>
                            <div className="text-xs font-medium mt-1" style={{ color: day.color ?? '#38bdf8' }}>
                              {day.activities?.length ?? 0} activities · Est. {fmt(day.activities?.reduce((s, a) => s + (a.cost ?? 0), 0) * trip.travelers)}
                            </div>
                          </div>
                        </div>
                        {expandedDay === day.day ? <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" /> : <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />}
                      </button>

                      {expandedDay === day.day && (
                        <div className="mt-6 border-t border-white/5 pt-6">
                          {day.activities?.map((act, si) => (
                            <div key={si} className="flex gap-0 items-stretch mb-1">
                              <div className="flex flex-col items-center mr-4" style={{ minWidth: 68 }}>
                                <span className="text-[11px] font-mono text-slate-500 w-16 text-right shrink-0 mt-1.5">{act.time}</span>
                              </div>
                              <div className="flex flex-col items-center mr-4">
                                <div className="w-3.5 h-3.5 rounded-full border-2 shrink-0 mt-1.5" style={{ borderColor: day.color ?? '#38bdf8', background: act.highlight ? (day.color ?? '#38bdf8') : `${day.color ?? '#38bdf8'}20` }} />
                                {si < (day.activities?.length ?? 0) - 1 && <div className="w-px flex-1 mt-1 mb-1" style={{ background: `${day.color ?? '#38bdf8'}20`, minHeight: 20 }} />}
                              </div>
                              <div className="flex-1 mb-4 p-4 rounded-xl" style={{ background: act.highlight ? `${day.color ?? '#38bdf8'}06` : 'rgba(255,255,255,0.02)', border: `1px solid ${act.highlight ? (day.color ?? '#38bdf8') + '30' : 'rgba(255,255,255,0.05)'}` }}>
                                <div className="flex flex-wrap items-start gap-2 mb-2">
                                  <span className="text-xl">{act.emoji}</span>
                                  <div className="flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-bold text-white text-sm">{act.title}</span>
                                      {act.highlight && <span className="text-[10px] px-2 py-0.5 rounded-full font-bold" style={{ background: `${day.color ?? '#38bdf8'}25`, color: day.color ?? '#38bdf8' }}>★ Highlight</span>}
                                      <TypeBadge type={act.type} />
                                    </div>
                                    {act.location && <div className="text-xs text-slate-400 mt-0.5">📍 {act.location}</div>}
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    {(act.cost ?? 0) > 0 && <span className="cost-badge text-xs">{fmt((act.cost ?? 0) * trip.travelers)}<span className="text-[9px] opacity-70 ml-1">total</span></span>}
                                    {act.duration && <span className="text-[10px] text-slate-500 flex items-center gap-0.5"><Clock className="w-3 h-3" />{act.duration}</span>}
                                  </div>
                                </div>
                                <p className="text-xs text-slate-300 leading-relaxed mb-2">{act.description}</p>
                                {act.costNote && <p className="text-[11px] text-slate-500 mb-2 italic">{act.costNote}</p>}
                                {act.tips && (
                                  <div className="flex items-start gap-2 p-2 rounded-lg mt-2" style={{ background: 'rgba(56,189,248,0.06)', border: '1px solid rgba(56,189,248,0.15)' }}>
                                    <Info className="w-3 h-3 text-sky-400 shrink-0 mt-0.5" />
                                    <p className="text-[11px] text-sky-300 leading-relaxed"><span className="font-semibold">Pro tip: </span>{act.tips}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Local transport */}
                  {plan.localTransport && (
                    <div className="glass-card p-5">
                      <div className="flex items-center gap-2 mb-3"><Car className="w-4 h-4 text-sky-400" /><span className="font-bold text-white">Getting Around {plan.destination.name}</span></div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <div className="section-label mb-2">Options & Prices</div>
                          <ul className="space-y-1">{plan.localTransport.options?.map((o, i) => <li key={i} className="text-xs text-slate-300 flex gap-2"><span className="text-sky-400">→</span>{o}</li>)}</ul>
                        </div>
                        <div>
                          <div className="section-label mb-2">Apps to Use</div>
                          <div className="flex flex-wrap gap-2 mb-3">{plan.localTransport.apps?.map((a, i) => <span key={i} className="tag tag-sky text-xs">{a}</span>)}</div>
                          <ul className="space-y-1">{plan.localTransport.tips?.map((t, i) => <li key={i} className="text-xs text-slate-400 flex gap-2"><span className="text-amber-400">!</span>{t}</li>)}</ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ══ FLIGHTS ══ */}
              {activeTab === 'flights' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Plane className="w-5 h-5 text-sky-400" />
                    <h3 className="text-xl font-bold text-white">Flight Options</h3>
                    <span className="text-sm text-slate-400">{trip.from} → {trip.to} · {trip.departDate}</span>
                  </div>
                  {(plan.flights ?? []).map((f, i) => (
                    <div key={i} className="transport-card">
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4 flex-1">
                          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0" style={{ background: 'rgba(56,189,248,0.1)' }}>
                            {f.airline?.includes('IndiGo') ? '💙' : f.airline?.includes('Air India') ? '🇮🇳' : f.airline?.includes('Vistara') ? '⭐' : f.airline?.includes('SpiceJet') ? '🌶️' : '✈️'}
                          </div>
                          <div>
                            <div className="font-bold text-white">{f.airline}</div>
                            <div className="text-xs text-slate-400 font-mono">{f.flightNo} · {f.aircraft}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 flex-1 justify-center">
                          <div className="text-center">
                            <div className="text-2xl font-black text-white">{f.departure?.time}</div>
                            <div className="text-xs text-slate-400 font-mono">{f.departure?.code}</div>
                            <div className="text-[10px] text-slate-500">{f.departure?.airport}</div>
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <div className="text-xs text-slate-400">{f.duration}</div>
                            <div className="flex items-center gap-1">
                              <div className="w-12 h-px" style={{ background: 'linear-gradient(90deg,rgba(56,189,248,0.4),rgba(129,140,248,0.4))' }} />
                              <Plane className="w-3 h-3 text-sky-400" />
                              <div className="w-12 h-px" style={{ background: 'linear-gradient(90deg,rgba(129,140,248,0.4),rgba(56,189,248,0.4))' }} />
                            </div>
                            <div className="text-[10px] text-slate-500">{f.stops}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-black text-white">{f.arrival?.time}</div>
                            <div className="text-xs text-slate-400 font-mono">{f.arrival?.code}</div>
                            <div className="text-[10px] text-slate-500">{f.arrival?.airport}</div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-2xl font-black text-sky-400">{fmt(f.pricePerPerson ?? 0)}</div>
                          <div className="text-xs text-slate-400">/person · Total: {fmt(f.totalPrice ?? 0)}</div>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-white/5 flex flex-wrap items-center gap-3">
                        {f.baggage && <span className="text-xs text-slate-400"><Luggage className="w-3 h-3 inline mr-1 text-sky-400" />{f.baggage}</span>}
                        {f.amenities?.map((a, ai) => <span key={ai} className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(56,189,248,0.1)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.2)' }}>{a}</span>)}
                      </div>
                      {f.bookingNote && <div className="mt-2 text-xs text-amber-400/80 flex items-start gap-1"><Info className="w-3 h-3 shrink-0 mt-0.5" />{f.bookingNote}</div>}
                    </div>
                  ))}
                  <div className="glass-card p-4 flex items-start gap-3">
                    <Info className="w-5 h-5 text-sky-400 shrink-0" />
                    <div className="text-xs text-slate-400">Prices are AI estimates based on route and season. Book on <span className="text-sky-400 font-semibold">MakeMyTrip, Ixigo, Cleartrip</span> or directly on airline websites for real-time prices. Set Google Flights price alerts 3–6 weeks before travel.</div>
                  </div>
                </div>
              )}

              {/* ══ TRAINS ══ */}
              {activeTab === 'trains' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Train className="w-5 h-5 text-violet-400" />
                    <h3 className="text-xl font-bold text-white">Train Options</h3>
                    <span className="text-sm text-slate-400">{trip.from} → {trip.to}</span>
                  </div>
                  {(plan.trains ?? []).map((t, i) => (
                    <div key={i} className="transport-card">
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4 flex-1">
                          <div className="text-3xl">🚆</div>
                          <div>
                            <div className="font-bold text-white">{t.name}</div>
                            <div className="text-xs text-slate-400 font-mono">#{t.number} · {t.type}</div>
                            <div className="text-xs text-slate-500 mt-0.5">Runs: {t.runsOn}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-6 flex-1 justify-center">
                          <div className="text-center">
                            <div className="text-xl font-black text-white">{t.departure?.time}</div>
                            <div className="text-xs text-slate-400">{t.departure?.station}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-xs text-slate-400">{t.duration}</div>
                            <div className="w-20 h-px my-1" style={{ background: 'linear-gradient(90deg,rgba(129,140,248,0.4),rgba(56,189,248,0.4))' }} />
                          </div>
                          <div className="text-center">
                            <div className="text-xl font-black text-white">{t.arrival?.time}</div>
                            <div className="text-xs text-slate-400">{t.arrival?.station}</div>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-white/5">
                        <div className="text-xs text-slate-400 mb-2 font-semibold uppercase tracking-wider">Fares ({trip.travelers} traveler{trip.travelers > 1 ? 's' : ''})</div>
                        <div className="flex flex-wrap gap-3 mb-3">
                          {t.classes?.map((cls, ci) => (
                            <div key={ci} className="flex flex-col items-center px-3 py-2 rounded-lg" style={{ background: 'rgba(129,140,248,0.1)', border: '1px solid rgba(129,140,248,0.25)' }}>
                              <span className="text-[10px] text-slate-400 font-mono">{cls.name}</span>
                              <span className="font-bold text-violet-400">{fmt(cls.pricePerPerson ?? 0)} <span className="text-[10px] font-normal">/person</span></span>
                              <span className="text-[10px] text-slate-500">Total: {fmt(cls.totalPrice ?? 0)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-2">{t.amenities?.map((a, ai) => <span key={ai} className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(129,140,248,0.1)', color: '#818cf8', border: '1px solid rgba(129,140,248,0.2)' }}>{a}</span>)}</div>
                        {t.tip && <div className="mt-2 text-xs text-amber-400/80 flex items-start gap-1"><Info className="w-3 h-3 shrink-0 mt-0.5" />{t.tip}</div>}
                      </div>
                    </div>
                  ))}
                  <div className="glass-card p-4 flex items-start gap-3">
                    <Info className="w-5 h-5 text-violet-400 shrink-0" />
                    <div className="text-xs text-slate-400">Book at <span className="text-violet-400 font-semibold">irctc.co.in</span> or apps like <span className="text-violet-400">Ixigo, Confirmtkt</span>. Tatkal opens 1 day before, Premium Tatkal 2 days before. Real-time PNR status on NTES app.</div>
                  </div>
                </div>
              )}

              {/* ══ BUSES ══ */}
              {activeTab === 'buses' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Bus className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-xl font-bold text-white">Bus Options</h3>
                    <span className="text-sm text-slate-400">{trip.from} → {trip.to}</span>
                  </div>
                  {(plan.buses ?? []).map((b, i) => (
                    <div key={i} className="transport-card">
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4 flex-1">
                          <div className="text-3xl">🚌</div>
                          <div>
                            <div className="font-bold text-white">{b.operator}</div>
                            <div className="text-sm text-slate-400">{b.type} · {b.seatType}</div>
                            <Stars r={b.rating ?? 4} />
                          </div>
                        </div>
                        <div className="flex items-center gap-6 flex-1 justify-center">
                          <div className="text-center">
                            <div className="text-xl font-black text-white">{b.departure?.time}</div>
                            <div className="text-xs text-slate-400">{b.departure?.point}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-xs text-slate-400">{b.duration}</div>
                            <div className="w-16 h-px my-1" style={{ background: 'linear-gradient(90deg,rgba(16,185,129,0.4),rgba(56,189,248,0.4))' }} />
                          </div>
                          <div className="text-center">
                            <div className="text-xl font-black text-white">{b.arrival?.time}</div>
                            <div className="text-xs text-slate-400">{b.arrival?.point}</div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-2xl font-black text-emerald-400">{fmt(b.pricePerPerson ?? 0)}</div>
                          <div className="text-xs text-slate-400">/person · Total: {fmt(b.totalPrice ?? 0)}</div>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-white/5 flex flex-wrap items-center gap-3">
                        <span className="text-xs text-slate-400"><Ticket className="w-3 h-3 inline mr-1 text-emerald-400" />{b.cancellation}</span>
                        {b.amenities?.map((a, ai) => <span key={ai} className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>{a}</span>)}
                      </div>
                    </div>
                  ))}
                  <div className="glass-card p-4 flex items-start gap-3">
                    <Info className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div className="text-xs text-slate-400">Book on <span className="text-emerald-400 font-semibold">RedBus, Abhibus, MakeMyTrip</span>. Compare operators and read recent reviews before booking. Night buses save a hotel night.</div>
                  </div>
                </div>
              )}

              {/* ══ HOTELS ══ */}
              {activeTab === 'hotels' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
                    <div className="flex items-center gap-2">
                      <Hotel className="w-5 h-5 text-violet-400" />
                      <h3 className="text-xl font-bold text-white">Hotels in {trip.to}</h3>
                      <span className="text-sm text-slate-400">· {days} nights</span>
                    </div>
                    <div className="flex bg-white/5 p-1 rounded-xl">
                      {['All', 'Budget', 'Mid-range', 'Luxury'].map(t => (
                        <button key={t} onClick={() => setHotelTab(t as any)} className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${hotelTab === t ? 'bg-violet-500 text-white' : 'text-slate-400 hover:text-white'}`}>
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  {(plan.hotels ?? []).filter(h => hotelTab === 'All' || h.category?.toLowerCase()?.includes(hotelTab.toLowerCase())).map((h, i) => (
                    <div key={i} className="transport-card">
                      <div className="flex flex-col md:flex-row justify-between gap-4">
                        <div className="flex items-start gap-4 flex-1">
                          <div className="text-4xl">{h.icon ?? '🏨'}</div>
                          <div>
                            <a href={`https://www.google.com/search?q=${encodeURIComponent(h.name + ' hotel ' + trip.to)}`} target="_blank" rel="noopener noreferrer" className="font-bold text-white hover:text-violet-400 hover:underline transition-colors decoration-violet-400/50 underline-offset-4">{h.name} ↗</a>
                            <div className="text-sm text-slate-400">{h.category} · 📍 {h.area}</div>
                            <Stars r={h.rating ?? 4} />
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs text-slate-400 mb-1">Per night</div>
                          <div className="text-2xl font-black text-violet-400">{fmt(h.pricePerNight ?? 0)}</div>
                          <div className="text-xs text-emerald-400 font-bold mb-1">Total ({days}n): {fmt(h.totalCost ?? 0)}</div>
                          <div className="text-xs text-amber-400 font-semibold bg-amber-500/10 px-2 py-0.5 rounded-full inline-block">≈ {fmt((h.totalCost ?? 0) / trip.travelers)} / person</div>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-white/5">
                        <div className="flex flex-wrap gap-2 mb-2">{h.highlights?.map((hl, hi) => <span key={hi} className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(129,140,248,0.1)', color: '#818cf8', border: '1px solid rgba(129,140,248,0.2)' }}>✓ {hl}</span>)}</div>
                        {h.bookingTip && <div className="text-xs text-amber-400/80 flex items-start gap-1"><Info className="w-3 h-3 shrink-0 mt-0.5" />{h.bookingTip}</div>}
                      </div>
                    </div>
                  ))}
                  <div className="glass-card p-4 flex items-start gap-3">
                    <Info className="w-5 h-5 text-violet-400 shrink-0" />
                    <div className="text-xs text-slate-400">Book on <span className="text-violet-400 font-semibold">Booking.com, MakeMyTrip, Goibibo</span>. Compare with hotel's direct website — often cheaper. Read reviews from last 3 months. Book refundable rates when possible.</div>
                  </div>
                </div>
              )}

              {/* ══ CAFES ══ */}
              {activeTab === 'cafes' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Coffee className="w-5 h-5 text-amber-400" />
                    <h3 className="text-xl font-bold text-white">Cafés & Restaurants in {trip.to}</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(plan.cafes ?? []).map((c, i) => (
                      <div key={i} className="activity-card">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <a href={`https://www.google.com/search?q=${encodeURIComponent(c.name + ' ' + trip.to)}`} target="_blank" rel="noopener noreferrer" className="font-bold text-white text-sm hover:text-amber-400 hover:underline transition-colors decoration-amber-400/50 underline-offset-4">{c.name} ↗</a>
                            <div className="text-xs text-slate-400">📍 {c.area} · {c.type}</div>
                          </div>
                          <Stars r={c.rating ?? 4} />
                        </div>
                        <div className="text-xs text-amber-300 mb-2 italic">"{c.specialty}"</div>
                        {c.mustTry && c.mustTry.length > 0 && (
                          <div className="mb-2">
                            <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Must Try</div>
                            <div className="flex flex-wrap gap-1">{c.mustTry.map((d, di) => <span key={di} className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(245,158,11,0.1)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.2)' }}>{d}</span>)}</div>
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-emerald-400 font-bold">{c.priceRange}/person</span>
                          <span className="text-xs text-slate-500">{c.hours}</span>
                        </div>
                        {c.tip && <div className="mt-2 text-[11px] text-sky-300/80 flex items-start gap-1"><Info className="w-3 h-3 shrink-0 mt-0.5 text-sky-400" />{c.tip}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ══ MAP ══ */}
              {activeTab === 'map' && weather && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="w-5 h-5 text-sky-400" />
                    <h3 className="text-xl font-bold text-white">Interactive Map of {trip.to}</h3>
                  </div>
                  <div className="h-[500px] w-full rounded-2xl overflow-hidden glass-card p-2 relative z-0">
                    <DynamicMap lat={weather.location.latitude} lng={weather.location.longitude} city={weather.location.name} />
                  </div>
                </div>
              )}

              {/* ══ BUDGET ══ */}
              {activeTab === 'budget' && plan.budget && (
                <div className="space-y-5">
                  <div className="flex items-center gap-2"><TrendingUp className="w-5 h-5 text-emerald-400" /><h3 className="text-xl font-bold text-white">Budget Breakdown</h3><span className="text-xs text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">AI Generated</span></div>
                  <div className="glass-card p-6 text-center">
                    <div className="text-sm text-slate-400 mb-1">Estimated Cost Per Person</div>
                    <div className="text-5xl font-black mb-2" style={{ background: 'linear-gradient(90deg,#38bdf8,#818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{fmt(plan.budget.perPerson ?? 0)}</div>
                    <div className="flex justify-center gap-6 text-sm mt-2">
                      <div><span className="text-slate-400">Total for {trip.travelers} traveler{trip.travelers > 1 ? 's' : ''} </span><span className="text-white font-bold">{fmt(plan.budget.totalEstimate ?? 0)}</span></div>
                      <div className="w-px bg-white/10" />
                      <div><span className="text-slate-400">Per day </span><span className="text-white font-bold">{fmt(plan.budget.perDay ?? 0)}</span></div>
                    </div>
                    <div className="mt-3 text-sm font-semibold" style={{ color: (plan.budget.totalEstimate ?? 0) <= totalBudget ? '#10b981' : '#ef4444' }}>
                      {(plan.budget.totalEstimate ?? 0) <= totalBudget ? `✅ ${fmt(totalBudget - (plan.budget.totalEstimate ?? 0))} within your budget!` : `⚠️ ${fmt((plan.budget.totalEstimate ?? 0) - totalBudget)} over budget — consider adjustments`}
                    </div>
                  </div>

                  <div className="glass-card p-6 space-y-4">
                    {[
                      { key: 'transport', label: 'Transport', emoji: '✈️', color: '#38bdf8' },
                      { key: 'accommodation', label: 'Accommodation', emoji: '🏨', color: '#818cf8' },
                      { key: 'food', label: 'Food & Cafés', emoji: '🍽️', color: '#f59e0b' },
                      { key: 'activities', label: 'Activities', emoji: '⚡', color: '#f472b6' },
                      { key: 'localTransport', label: 'Local Transport', emoji: '🚕', color: '#06b6d4' },
                      { key: 'shopping', label: 'Shopping', emoji: '🛍️', color: '#10b981' },
                      { key: 'miscellaneous', label: 'Miscellaneous', emoji: '🛡️', color: '#94a3b8' },
                    ].map(({ key, label, emoji, color }) => {
                      const item = plan.budget[key as keyof BudgetData] as { amount: number; note: string } | undefined;
                      if (!item) return null;
                      const total = plan.budget.totalEstimate ?? 1;
                      const pct = Math.round((item.amount / total) * 100);
                      return (
                        <div key={key}>
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2"><span>{emoji}</span><span className="font-semibold text-white text-sm">{label}</span><span className="text-xs text-slate-500 hidden sm:inline">· {item.note}</span></div>
                            <div className="text-right">
                              <span className="font-bold text-white">{fmt(item.amount / trip.travelers)}<span className="text-[10px] font-normal text-slate-400 ml-1">/person</span></span>
                              <span className="text-xs text-slate-500 ml-2">Total: {fmt(item.amount)} ({pct}%)</span>
                            </div>
                          </div>
                          <div className="budget-meter-bar"><div className="budget-meter-fill" style={{ width: `${pct}%`, background: `linear-gradient(90deg,${color}60,${color})` }} /></div>
                        </div>
                      );
                    })}
                  </div>

                  {plan.budget.savingTips && (
                    <div className="glass-card p-5">
                      <div className="flex items-center gap-2 mb-3"><AlertCircle className="w-4 h-4 text-sky-400" /><span className="font-bold text-white">AI Money-Saving Tips for {trip.to}</span></div>
                      <ul className="space-y-2">{plan.budget.savingTips.map((t, i) => <li key={i} className="flex gap-2 text-xs text-slate-300"><span className="text-sky-400 shrink-0">→</span>{t}</li>)}</ul>
                    </div>
                  )}
                </div>
              )}

              {/* ══ WEATHER ══ */}
              {activeTab === 'weather' && weather && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2"><Sun className="w-5 h-5 text-amber-400" /><h3 className="text-xl font-bold text-white">Weather Forecast — {weather.location.name}</h3><span className="text-xs text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">Live Data</span></div>
                  <div className="glass-card p-5">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      {[
                        { label: 'Avg High', value: `${weather.summary.avgMax}°C`, emoji: '🌡️', color: '#f59e0b' },
                        { label: 'Avg Low', value: `${weather.summary.avgMin}°C`, emoji: '❄️', color: '#38bdf8' },
                        { label: 'Rainy Days', value: `${weather.summary.rainyDays}`, emoji: '🌧️', color: '#818cf8' },
                        { label: 'Days Forecast', value: `${weather.summary.totalDays}`, emoji: '📅', color: '#10b981' },
                      ].map((s, i) => (
                        <div key={i} className="text-center p-3 rounded-xl" style={{ background: `${s.color}08`, border: `1px solid ${s.color}20` }}>
                          <div className="text-2xl mb-1">{s.emoji}</div>
                          <div className="text-xl font-bold text-white">{s.value}</div>
                          <div className="text-xs text-slate-400">{s.label}</div>
                        </div>
                      ))}
                    </div>
                    <div className="p-3 rounded-xl mb-4" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
                      <span className="text-sm text-amber-300">💡 {weather.summary.recommendation}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2">
                      {weather.days.map((d, i) => (
                        <div key={i} className="flex flex-col items-center gap-2 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                          <div className="text-[10px] text-slate-400 text-center">{new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
                          <div className="text-2xl">{d.emoji}</div>
                          <div className="text-xs font-bold text-white">{d.maxTemp}°C</div>
                          <div className="text-[10px] text-slate-500">{d.minTemp}°C</div>
                          <div className="text-[10px] text-slate-400 text-center">{d.condition}</div>
                          {parseFloat(d.precipitation) > 2 && (
                            <div className="flex items-center gap-0.5 text-[10px] text-sky-400">
                              <CloudRain className="w-3 h-3" />{d.precipitation}mm
                            </div>
                          )}
                          {d.windspeed > 20 && (
                            <div className="flex items-center gap-0.5 text-[10px] text-violet-400">
                              <Wind className="w-3 h-3" />{d.windspeed}km/h
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* EMPTY STATE */}
          {!plan && !loading && !error && (
            <div className="text-center py-20">
              <div className="text-7xl mb-4 animate-bounce">🌏</div>
              <h3 className="text-2xl font-bold text-slate-200 mb-2">Where to next?</h3>
              <p className="text-slate-500 mb-2">AI generates real cafés, accurate trains, flights, buses & full hour-by-hour itinerary</p>
              <p className="text-xs text-slate-600 mb-6">Powered by Gemini AI (free) + Open-Meteo live weather (no key needed)</p>
              <div className="flex flex-wrap justify-center gap-3">
                {['🏖️ Goa', '🏔️ Manali', '🏰 Jaipur', '🌴 Kerala', '🗻 Leh', '⛩️ Varanasi', '🌊 Andaman', '🏛️ Hampi', '🌊 Pondicherry', '🏯 Mysore'].map(d => (
                  <button key={d} onClick={() => setTrip(p => ({ ...p, to: d.split(' ')[1] }))} className="tag tag-sky cursor-pointer">{d}</button>
                ))}
              </div>
            </div>
          )}
        </main>

        <footer className="border-t border-white/5 mt-12 py-6 text-center">
          <p className="text-slate-500 text-sm">✦ TravelAI — Gemini AI + Open-Meteo · All free · Prices are AI estimates, verify before booking</p>
        </footer>
      </div>
    </div>
  );
}
