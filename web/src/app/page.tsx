import type { Metadata } from 'next'
import { LandingPage } from '../features/landing/LandingPage.tsx'

const description =
  'TokenLens is an AI gateway for OpenAI, Anthropic and Gemini. Every request reserves its cost against a monthly cap before the provider call. Over the cap, it gets a 429 and costs $0.'

export const metadata: Metadata = {
  title: 'TokenLens | AI spend caps enforced at the gateway',
  description,
  openGraph: {
    title: 'TokenLens | AI spend caps enforced at the gateway',
    description,
    type: 'website',
    siteName: 'TokenLens',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TokenLens | AI spend caps enforced at the gateway',
    description,
  },
}

export default function Page() {
  return <LandingPage />
}
