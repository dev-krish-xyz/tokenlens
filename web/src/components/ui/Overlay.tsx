'use client'

import { useEffect } from 'react'
import { IconX } from '@tabler/icons-react'

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
}

export function Drawer({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  useEscape(open, onClose)
  if (!open) return null
  return (
    <div className="tl-backdrop" onClick={onClose}>
      <div
        className="tl-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tl-overlay-h">
          <h2>{title}</h2>
          <button type="button" className="tl-icon-btn" onClick={onClose} aria-label="Close">
            <IconX size={16} stroke={1.7} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  useEscape(open, onClose)
  if (!open) return null
  return (
    <div className="tl-backdrop" onClick={onClose}>
      <div
        className="tl-modal"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}
