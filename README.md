# NextSafar 🚀

**🌍 Live Demo:** [https://nextsafarss-qmonjdp5n-chiccoos-projects.vercel.app/](https://nextsafarss-qmonjdp5n-chiccoos-projects.vercel.app/)
NextSafar is a completely free, AI-powered Indian travel planner built with Next.js and the Groq API. It generates highly personalized itineraries, estimates realistic budgets, visualizes destinations on a map, and allows you to share your plans via custom URLs.

## Features
- **Multi-Step AI Generation:** Choose your preferred transport (Flights, Trains, Buses) first, then generate an itinerary perfectly tailored around it.
- **Budget Intelligence:** Emphasizes realistic per-person costs. Uses a strict AI prompt to prevent over-budgeting, prioritizing affordable transport and budget hotels if necessary.
- **Interactive Maps:** Free interactive mapping of destinations powered by `react-leaflet` and OpenStreetMap.
- **Real Destination Photos:** Dynamic fetching of beautiful destination backgrounds from Unsplash.
- **Save & Share:** Share your generated trip via a unique URL (powered by JSONBin).
- **Blazing Fast:** Powered by Llama 3.1 8B running on Groq hardware.

## Prerequisites
To run this application, you will need the following free API keys:
1. **Groq API Key:** Get it free at [console.groq.com](https://console.groq.com)
2. **Unsplash API Key:** Get it free at [unsplash.com/developers](https://unsplash.com/developers)
3. **JSONBin API Key:** Get it free at [jsonbin.io](https://jsonbin.io)

## Setup Instructions

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy the example environment file:
   ```bash
   cp .env.example .env.local
   ```
4. Paste your API keys into `.env.local`
5. Start the development server:
   ```bash
   npm run dev
   ```
6. Open [http://localhost:3000](http://localhost:3000)

## Deployment (Vercel)
Due to the usage of secure Next.js API Routes for communicating with the AI and databases, **this application cannot be hosted on GitHub Pages (which only supports static HTML sites)**.

The recommended, free, and easiest way to host this app is using **Vercel**.
1. Create a free account at [Vercel](https://vercel.com).
2. Connect your GitHub account and import your `NextSafar` repository.
3. In the "Environment Variables" section of the Vercel deployment screen, add your three API keys:
   - `GROQ_API_KEY`
   - `UNSPLASH_ACCESS_KEY`
   - `JSONBIN_API_KEY`
4. Click **Deploy**. Vercel will build and host your app with a free, secure `https` URL!
