'use client'
import { useState } from 'react'
import { ui } from '@/lib/ui'

export default function Sincronizar() {
  const [msg, setMsg] = useState('')
  async function rodar() {
    setMsg('Sincronizando…')
    const r = await fetch('/api/alesp/sincronizar', { method: 'POST', body: JSON.stringify({ modo: 'base' }) })
    const j = await r.json().catch(() => ({ error: 'Tempo esgotado.' }))
    if (!r.ok) return setMsg(j.error)
    location.reload()
  }
  return <span><button className={ui.btnSmAzul} onClick={rodar}>Sincronizar com a ALESP</button> <span className="text-xs">{msg}</span></span>
}
