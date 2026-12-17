'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Modal from '@/components/Modal'
import { ui } from '@/lib/ui'

type U = { id: string; nome: string; email: string | null; telefone: string | null; papel: string; ativo: boolean; perfil_acesso_id: string | null }
const PAPEIS = [['administrador', 'Administrador'], ['coordenador', 'Coordenador'], ['assessor', 'Assessor'], ['gabinete', 'Gabinete'], ['usuario', 'Usuário (sem papel)']]

async function chamar(metodo: 'POST' | 'PATCH', corpo: any) {
  const r = await fetch('/api/usuarios', { method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ?? 'Erro na operação.')
}

export default function UsuariosGestao({ usuarios, perfis, meuId }: { usuarios: U[]; perfis: { id: string; nome: string }[]; meuId: string }) {
  const router = useRouter()
  const [novo, setNovo] = useState(false)
  const [form, setForm] = useState({ nome: '', email: '', senha: '', papel: 'usuario', perfil_acesso_id: '' })
  const [senhaDe, setSenhaDe] = useState<U | null>(null)
  const [novaSenha, setNovaSenha] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function executar(fn: () => Promise<void>) {
    setErro(''); setOcupado(true)
    try { await fn(); router.refresh() } catch (e: any) { setErro(e.message); alert(e.message) } finally { setOcupado(false) }
  }
  const atualizar = (id: string, campos: any) => executar(() => chamar('PATCH', { id, ...campos }))

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button className={ui.btn} onClick={() => { setErro(''); setNovo(true) }}>+ Nova conta</button></div>
      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line"><th className={ui.th}>Nome</th><th className={ui.th}>E-mail</th><th className={ui.th}>Papel</th><th className={ui.th}>Perfil de acesso</th><th className={ui.th}>Situação</th><th className={ui.th}></th></tr></thead>
          <tbody>
            {usuarios.map((u) => {
              const eu = u.id === meuId
              return (
                <tr key={u.id} className={`border-b border-paper-dim ${u.ativo ? '' : 'opacity-60'}`}>
                  <td className="p-3 font-medium">{u.nome}{eu && <span className="ml-2 text-[10px] text-slate-500">(você)</span>}</td>
                  <td className="p-3">{u.email}</td>
                  <td className="p-3">
                    <select disabled={eu || ocupado} value={u.papel} onChange={(e) => atualizar(u.id, { papel: e.target.value })} className={`${ui.input} py-1.5`}>
                      {PAPEIS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                    </select>
                  </td>
                  <td className="p-3">
                    <select disabled={ocupado} value={u.perfil_acesso_id ?? ''} onChange={(e) => atualizar(u.id, { perfil_acesso_id: e.target.value || null })} className={`${ui.input} py-1.5`}>
                      <option value="">{u.papel === 'administrador' ? 'Acesso total (admin)' : 'Sem acesso'}</option>
                      {perfis.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                    </select>
                  </td>
                  <td className="p-3">{u.ativo ? 'Ativa' : 'Desativada'}</td>
                  <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                    <button className={ui.btnSmAzul} onClick={() => { setNovaSenha(''); setSenhaDe(u) }}>Redefinir senha</button>
                    {!eu && <button className={u.ativo ? ui.btnSmVermelho : ui.btnSmAzul} disabled={ocupado} onClick={() => atualizar(u.id, { ativo: !u.ativo })}>{u.ativo ? 'Desativar' : 'Reativar'}</button>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {novo && (
        <Modal titulo="Nova conta" onClose={() => setNovo(false)}>
          <div className="space-y-3">
            <input className={ui.input} placeholder="Nome completo *" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            <input className={ui.input} type="email" placeholder="E-mail *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className={ui.input} type="password" placeholder="Senha inicial (mín. 10 caracteres) *" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} />
            <select className={ui.input} value={form.papel} onChange={(e) => setForm({ ...form, papel: e.target.value })}>{PAPEIS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}</select>
            <select className={ui.input} value={form.perfil_acesso_id} onChange={(e) => setForm({ ...form, perfil_acesso_id: e.target.value })}>
              <option value="">Sem perfil de acesso</option>{perfis.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
          {erro && <p className="text-sm text-red-700 mt-3">{erro}</p>}
          <div className="flex justify-end gap-2 mt-5">
            <button className={ui.btnGhost} onClick={() => setNovo(false)}>Cancelar</button>
            <button className={ui.btn} disabled={ocupado} onClick={() => executar(async () => { await chamar('POST', { ...form, perfil_acesso_id: form.perfil_acesso_id || null }); setNovo(false); setForm({ nome: '', email: '', senha: '', papel: 'usuario', perfil_acesso_id: '' }) })}>Criar conta</button>
          </div>
        </Modal>
      )}

      {senhaDe && (
        <Modal titulo={`Nova senha — ${senhaDe.nome}`} onClose={() => setSenhaDe(null)}>
          <input className={ui.input} type="password" placeholder="Nova senha (mín. 10 caracteres)" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} />
          <div className="flex justify-end gap-2 mt-5">
            <button className={ui.btnGhost} onClick={() => setSenhaDe(null)}>Cancelar</button>
            <button className={ui.btn} disabled={ocupado} onClick={() => executar(async () => { await chamar('PATCH', { id: senhaDe.id, nova_senha: novaSenha }); setSenhaDe(null) })}>Salvar senha</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
