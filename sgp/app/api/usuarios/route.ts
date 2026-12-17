import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// Gestão de contas. Só administrador ativo pode chamar (conferido aqui, no servidor).
async function exigirAdminApi() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: p } = await supabase.from('perfis').select('papel, ativo').eq('id', user.id).single()
  return p?.papel === 'administrador' && p?.ativo ? user : null
}

const PAPEIS = ['administrador', 'coordenador', 'assessor', 'gabinete', 'usuario']

// POST { email, senha, nome, papel, perfil_acesso_id } → cria a conta já com perfil
export async function POST(req: NextRequest) {
  const eu = await exigirAdminApi()
  if (!eu) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  const { email, senha, nome, papel = 'usuario', perfil_acesso_id = null } = await req.json()
  if (!email || !senha || !nome) return NextResponse.json({ error: 'Informe nome, e-mail e senha.' }, { status: 400 })
  if (String(senha).length < 10) return NextResponse.json({ error: 'A senha precisa ter ao menos 10 caracteres.' }, { status: 400 })
  if (!PAPEIS.includes(papel)) return NextResponse.json({ error: 'Papel inválido.' }, { status: 400 })

  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { nome } })
  if (error || !data.user) return NextResponse.json({ error: error?.message ?? 'Falha ao criar usuário.' }, { status: 400 })

  const { error: e2 } = await admin.from('perfis').upsert({ id: data.user.id, nome, email, papel, perfil_acesso_id, ativo: true }, { onConflict: 'id' })
  if (e2) return NextResponse.json({ error: e2.message }, { status: 500 })
  return NextResponse.json({ ok: true, id: data.user.id })
}

// PATCH { id, nome?, papel?, perfil_acesso_id?, ativo?, nova_senha? }
export async function PATCH(req: NextRequest) {
  const eu = await exigirAdminApi()
  if (!eu) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  const { id, nova_senha, ...campos } = await req.json()
  if (!id) return NextResponse.json({ error: 'Usuário não informado.' }, { status: 400 })
  if (id === eu.id && (campos.ativo === false || (campos.papel && campos.papel !== 'administrador')))
    return NextResponse.json({ error: 'Você não pode rebaixar nem desativar a si mesmo.' }, { status: 400 })

  const permitido: Record<string, any> = {}
  for (const k of ['nome', 'papel', 'perfil_acesso_id', 'ativo', 'telefone']) if (k in campos) permitido[k] = campos[k]
  if (permitido.papel && !PAPEIS.includes(permitido.papel)) return NextResponse.json({ error: 'Papel inválido.' }, { status: 400 })

  const admin = createAdminClient()
  if (Object.keys(permitido).length) {
    const { error } = await admin.from('perfis').update(permitido).eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  }
  if (nova_senha) {
    if (String(nova_senha).length < 10) return NextResponse.json({ error: 'A senha precisa ter ao menos 10 caracteres.' }, { status: 400 })
    const { error } = await admin.auth.admin.updateUserById(id, { password: nova_senha })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  }
  // conta desativada: derruba as sessões abertas
  if (permitido.ativo === false) await admin.auth.admin.signOut(id).catch(() => {})
  return NextResponse.json({ ok: true })
}
