'use client'

import type { CSSProperties } from 'react'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import '../../components/ledger/ledger.css'
import './styles/landing.css'
import { Nav } from './components/Nav.tsx'
import { Hero } from './components/Hero.tsx'
import { Runaway } from './components/Runaway.tsx'
import { Gateway } from './components/Gateway.tsx'
import { Controls } from './components/Controls.tsx'
import { Visibility } from './components/Visibility.tsx'
import { Setup } from './components/Setup.tsx'
import { Pricing } from './components/Pricing.tsx'
import { FAQ } from './components/FAQ.tsx'
import { Close } from './components/Close.tsx'
import { Footer } from './components/Footer.tsx'

export function LandingPage() {
  return (
    <div
      className={`lp ${GeistSans.variable} ${GeistMono.variable} ${GeistSans.className}`}
      style={{ '--font-geist-mono': GeistMono.style.fontFamily } as CSSProperties}
    >
      <a href="#main" className="lp-skip">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Runaway />
        <Gateway />
        <Controls />
        <Visibility />
        <Setup />
        <Pricing />
        <FAQ />
        <Close />
      </main>
      <Footer />
    </div>
  )
}
