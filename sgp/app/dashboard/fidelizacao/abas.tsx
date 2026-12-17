'use client'

import { useState } from 'react'

export default function Abas({ hoje, calendario }: { hoje: React.ReactNode; calendario: React.ReactNode }) {
  const [aba, setAba] = useState<'lista' | 'calendario'>('lista')
  const b = (ativo: boolean) => `px-4 py-2 text-sm font-semibold rounded-lg transition-base ${ativo ? 'bg-blue-500 text-white' : 'border border-line/70 text-slate-500 hover:bg-paper-dim'}`
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button className={b(aba === 'lista')} onClick={() => setAba('lista')}>Do mês</button>
        <button className={b(aba === 'calendario')} onClick={() => setAba('calendario')}>Calendário</button>
      </div>
      {aba === 'lista' ? hoje : calendario}
    </div>
  )
}
