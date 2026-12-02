'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { IconMenu2, IconX } from '@tabler/icons-react'
import { Wordmark } from './Mark.tsx'

const LINKS = [
  { label: 'How it works', href: '#gateway' },
  { label: 'Budgets', href: '#controls' },
  { label: 'Analytics', href: '#visibility' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
]

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const toggleRef = useRef<HTMLButtonElement>(null)
  const firstRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    firstRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }
    const onWide = () => window.innerWidth >= 900 && setOpen(false)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onWide)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onWide)
    }
  }, [open])

  return (
    <header className="lp-nav" data-scrolled={scrolled || open || undefined}>
      <div className="lp-wrap lp-nav-in">
        <Link href="/" className="lp-nav-brand" aria-label="TokenLens home">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="lp-nav-links">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="lp-link">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="lp-nav-end">
          <Link href="/login" className="lp-link lp-nav-signin">
            Sign in
          </Link>
          <Link href="/register" className="lp-btn" data-variant="primary" data-size="sm">
            Start free
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="lp-nav-toggle"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <IconX size={20} stroke={1.8} aria-hidden /> : <IconMenu2 size={20} stroke={1.8} aria-hidden />}
          </button>
        </div>
      </div>
      <div id={menuId} className="lp-menu" hidden={!open}>
        <nav aria-label="Main" className="lp-wrap lp-menu-in">
          {LINKS.map((l, i) => (
            <a key={l.href} ref={i === 0 ? firstRef : undefined} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <Link href="/login" onClick={() => setOpen(false)}>
            Sign in
          </Link>
          <Link href="/register" className="lp-btn" data-variant="primary" onClick={() => setOpen(false)}>
            Start free
          </Link>
        </nav>
      </div>
    </header>
  )
}
