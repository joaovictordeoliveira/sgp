// Cria (ou redefine a senha de) uma conta administradora. Uso: npm run criar-admin
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'node:crypto'

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: chave } = process.env
if (!url || !chave) throw new Error('Preencha NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local')
const email = (process.env.ADMIN_EMAIL || 'admin@admin.com').toLowerCase()
const senha = process.env.ADMIN_SENHA || randomBytes(12).toString('base64url')
const db = createClient(url, chave, { auth: { persistSession: false } })

const { data: lista, error: e1 } = await db.auth.admin.listUsers({ perPage: 1000 })
if (e1) throw e1
const existente = lista.users.find((u) => u.email?.toLowerCase() === email)
const { data, error } = existente
  ? await db.auth.admin.updateUserById(existente.id, { password: senha })
  : await db.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { nome: 'Administrador' } })
if (error) throw error
const { error: e2 } = await db.from('perfis').upsert({ id: data.user.id, nome: 'Administrador', email, papel: 'administrador', ativo: true })
if (e2) throw e2
console.log(`Conta pronta.\nE-mail: ${email}\nSenha: ${senha}\nGuarde a senha e ative o 2FA em Segurança.`)
