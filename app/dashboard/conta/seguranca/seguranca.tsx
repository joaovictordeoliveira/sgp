'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ui } from '@/lib/ui'

export default function Seguranca() {
  const supabase = useMemo(() => createClient(), [])
  const [senha, setSenha] = useState('')
  const [senha2, setSenha2] = useState('')
  const [msgSenha, setMsgSenha] = useState('')
  const [fatorAtivo, setFatorAtivo] = useState<{ id: string } | null>(null)
  const [cadastro, setCadastro] = useState<{ id: string; qr: string; segredo: string } | null>(null)
  const [codigo, setCodigo] = useState('')
  const [msg2fa, setMsg2fa] = useState('')

  async function carregar() {
    const { data } = await supabase.auth.mfa.listFactors()
    const f = data?.totp?.find((x) => x.status === 'verified')
    setFatorAtivo(f ? { id: f.id } : null)
  }
  useEffect(() => { carregar() }, []) // eslint-disable-line

  async function trocarSenha() {
    if (senha.length < 10) return setMsgSenha('Use ao menos 10 caracteres.')
    if (senha !== senha2) return setMsgSenha('As senhas não conferem.')
    const { error } = await supabase.auth.updateUser({ password: senha })
    setMsgSenha(error ? error.message : 'Senha alterada.')
    if (!error) { setSenha(''); setSenha2('') }
  }

  async function iniciar2fa() {
    setMsg2fa('')
    // remove tentativas antigas não verificadas
    const { data: l } = await supabase.auth.mfa.listFactors()
    for (const f of (l?.all ?? []).filter((x) => x.status !== 'verified')) await supabase.auth.mfa.unenroll({ factorId: f.id })
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `SGP ${new Date().toLocaleDateString('pt-BR')}` })
    if (error || !data) return setMsg2fa(error?.message ?? 'Não foi possível iniciar.')
    setCadastro({ id: data.id, qr: data.totp.qr_code, segredo: data.totp.secret })
  }

  async function confirmar2fa() {
    if (!cadastro) return
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: cadastro.id, code: codigo.trim() })
    if (error) return setMsg2fa('Código inválido. Confira o horário do celular e tente de novo.')
    setCadastro(null); setCodigo(''); setMsg2fa('Verificação em duas etapas ativada.'); carregar()
  }

  async function desativar2fa() {
    if (!fatorAtivo || !confirm('Desativar a verificação em duas etapas?')) return
    const { error } = await supabase.auth.mfa.unenroll({ factorId: fatorAtivo.id })
    setMsg2fa(error ? error.message : 'Verificação em duas etapas desativada.')
    carregar()
  }

  return (
    <div className="space-y-5">
      <div className={`${ui.card} p-6 space-y-3`}>
        <h2 className="font-semibold">Alterar senha</h2>
        <input type="password" className={ui.input} placeholder="Nova senha (mín. 10 caracteres)" value={senha} onChange={(e) => setSenha(e.target.value)} />
        <input type="password" className={ui.input} placeholder="Repita a nova senha" value={senha2} onChange={(e) => setSenha2(e.target.value)} />
        <div className="flex items-center justify-end gap-3">{msgSenha && <span className="text-sm text-slate-500">{msgSenha}</span>}<button className={ui.btn} onClick={trocarSenha}>Alterar senha</button></div>
      </div>

      <div className={`${ui.card} p-6 space-y-3`}>
        <h2 className="font-semibold">Verificação em duas etapas (app autenticador)</h2>
        <p className="text-sm text-slate-500">Recomendado: o sistema guarda dados de eleitores. Use Google Authenticator, Microsoft Authenticator ou similar.</p>
        {fatorAtivo ? (
          <div className="flex items-center justify-between"><span className="text-sm text-green-700 font-semibold">Ativada</span><button className={ui.btnSmVermelho} onClick={desativar2fa}>Desativar</button></div>
        ) : cadastro ? (
          <div className="space-y-3">
            <p className="text-sm">1. Escaneie o QR code no aplicativo. 2. Digite o código de 6 dígitos.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cadastro.qr} alt="QR code" className="w-44 h-44 border border-line rounded-lg bg-white" />
            <p className="text-xs text-slate-500 break-all">Ou digite a chave: <span className="font-mono">{cadastro.segredo}</span></p>
            <div className="flex gap-2"><input className={`${ui.input} max-w-[160px]`} inputMode="numeric" maxLength={6} placeholder="000000" value={codigo} onChange={(e) => setCodigo(e.target.value)} /><button className={ui.btn} onClick={confirmar2fa}>Confirmar</button></div>
          </div>
        ) : <button className={ui.btn} onClick={iniciar2fa}>Ativar verificação em duas etapas</button>}
        {msg2fa && <p className="text-sm text-slate-500">{msg2fa}</p>}
      </div>
    </div>
  )
}
