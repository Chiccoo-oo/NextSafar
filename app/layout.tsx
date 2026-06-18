import React from "react"
import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'TravelAI — Plan Your Perfect Trip Instantly',
  description: 'AI-powered travel planner. Get complete itineraries, transport options, activities, and budget breakdowns — all in one dashboard.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`font-sans antialiased`}>
        {children}
      </body>
    </html>
  )
}
