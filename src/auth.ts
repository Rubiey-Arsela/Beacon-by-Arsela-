import { Hono } from 'hono'
import type { Context, Next } from 'hono'

/**
 * Sign-in for Beacon: "Sign in with Arsela" only.
 *
 * Beacon hands sign-in to the Arsela App Hub (OpenID Connect: code + PKCE + client secret). The App Hub
 * only lets through people who may open Beacon (its company and per-person rules). Beacon then checks the
 * email against its own user list (Admin > Users): only Active people on that list get in, with the role
 * set there. Nobody is created here.
 *
 * The server keeps the session in an HttpOnly cookie and checks it on every data request, so Beacon's data
 * is no longer readable or writable without signing in. Beacon has no passwords of its own.
 *
 * Settings: ARSELA_CLIENT_ID (var) and ARSELA_CLIENT_SECRET (secret); ARSELA_ISSUER defaults to the live App Hub.
 */
export type Bindings = {
  DB: D1Database
  ARSELA_ISSUER?: string
  ARSELA_CLIENT_ID?: string
  ARSELA_CLIENT_SECRET?: string
}

export type BeaconUser = {
  email: string
  name?: string
  title?: string
  status?: string
  permissionRole?: string
  [k: string]: unknown
}

export type Vars = { user: BeaconUser; data: Record<string, any> | null }

const DEFAULT_ISSUER = 'https://arsela-app-hub.arsela.workers.dev'
const STATE_COOKIE = 'beacon_sso'
const SESSION_COOKIE = 'beacon_session'
const SESSION_SECONDS = 12 * 60 * 60
const enc = new TextEncoder()

const issuerOf = (env: Bindings) => (env.ARSELA_ISSUER || DEFAULT_ISSUER).replace(/\/$/, '')
export const ssoEnabled = (env: Bindings) => Boolean(env.ARSELA_CLIENT_ID && env.ARSELA_CLIENT_SECRET)
const callbackUrl = (reqUrl: string) => `${new URL(reqUrl).origin}/api/auth/arsela/callback`

function b64url(bytes: ArrayBuffer | Uint8Array) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let s = ''
  for (const b of arr) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function b64urlBytes(s: string) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4))
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0))
}
const random = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)))
const decodeJson = <T>(part: string) => JSON.parse(new TextDecoder().decode(b64urlBytes(part))) as T

async function hmac(secret: string, purpose: string, data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(`beacon:${purpose}:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(data)))
}
function sameString(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
async function seal(env: Bindings, purpose: string, value: object) {
  const payload = b64url(enc.encode(JSON.stringify(value)))
  return `${payload}.${await hmac(env.ARSELA_CLIENT_SECRET!, purpose, payload)}`
}
async function unseal<T extends { exp: number }>(env: Bindings, purpose: string, raw: string): Promise<T | null> {
  if (!raw || !ssoEnabled(env)) return null
  const [payload, sig] = raw.split('.')
  if (!payload || !sig || !sameString(sig, await hmac(env.ARSELA_CLIENT_SECRET!, purpose, payload))) return null
  try {
    const value = decodeJson<T>(payload)
    return typeof value.exp === 'number' && value.exp > Date.now() ? value : null
  } catch {
    return null
  }
}

function readCookie(header: string | undefined, name: string) {
  const m = header?.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return m ? decodeURIComponent(m[1]) : ''
}
function setCookie(c: Context, name: string, value: string, path: string, maxAge: number) {
  const secure = new URL(c.req.url).protocol === 'https:' ? '; Secure' : ''
  c.header('Set-Cookie', `${name}=${encodeURIComponent(value)}; HttpOnly; Path=${path}; Max-Age=${maxAge}; SameSite=Lax${secure}`, { append: true })
}

// ---- Beacon's shared state and its user list ----

export async function loadState(db: D1Database): Promise<Record<string, any> | null> {
  const row = await db.prepare('SELECT data FROM app_state WHERE id = 1').first<{ data: string }>()
  return row ? JSON.parse(row.data) : null
}

/** User records without any password field (Beacon no longer has passwords). */
export function cleanUsers(users: unknown): BeaconUser[] {
  if (!Array.isArray(users)) return []
  return users
    .filter((u): u is BeaconUser => !!u && typeof u === 'object' && typeof (u as BeaconUser).email === 'string')
    .map(({ password: _drop, ...rest }) => rest as BeaconUser)
}

export function activeUser(data: Record<string, any> | null, email: string) {
  const needle = email.trim().toLowerCase()
  const user = cleanUsers(data?.users).find((u) => u.email.trim().toLowerCase() === needle)
  if (!user) return { user: null, reason: 'no_account' as const }
  if (user.status === 'Inactive') return { user: null, reason: 'inactive' as const }
  return { user, reason: null }
}

/**
 * Lets a request through only with a valid Beacon session for someone who is still an Active Beacon user
 * (checked on every request, so removing or deactivating someone takes effect at once).
 */
export async function requireUser(c: Context<{ Bindings: Bindings; Variables: Vars }>, next: Next) {
  c.header('Cache-Control', 'no-store')
  const session = await unseal<{ email: string; exp: number }>(c.env, 'session', readCookie(c.req.header('Cookie'), SESSION_COOKIE))
  if (!session) return c.json({ error: 'Not signed in' }, 401)
  const data = await loadState(c.env.DB)
  const { user } = activeUser(data, session.email)
  if (!user) return c.json({ error: 'Not signed in' }, 401)
  c.set('user', user)
  c.set('data', data)
  await next()
}

/** Writes from the page must carry this header: other sites cannot add it without Beacon's permission. */
export async function requireAppHeader(c: Context, next: Next) {
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD' && c.req.header('x-requested-with') !== 'beacon') {
    return c.json({ error: 'Missing request header' }, 403)
  }
  await next()
}

// ---- ID token check ----

let jwksCache: { at: number; issuer: string; keys: (JsonWebKey & { kid?: string })[] } | null = null
async function hubKeys(issuer: string, refresh = false) {
  if (!refresh && jwksCache && jwksCache.issuer === issuer && Date.now() - jwksCache.at < 3600_000) return jwksCache.keys
  const res = await fetch(`${issuer}/oauth/jwks`, { headers: { accept: 'application/json' } })
  if (!res.ok) throw new Error(`jwks ${res.status}`)
  const { keys } = (await res.json()) as { keys: (JsonWebKey & { kid?: string })[] }
  jwksCache = { at: Date.now(), issuer, keys }
  return keys
}

async function verifyIdToken(idToken: string, env: Bindings, nonce: string) {
  const issuer = issuerOf(env)
  const [h, p, s] = idToken.split('.')
  if (!h || !p || !s) throw new Error('malformed')
  const header = decodeJson<{ alg?: string; kid?: string }>(h)
  if (header.alg !== 'RS256') throw new Error('alg')
  let jwk = (await hubKeys(issuer)).find((k) => k.kid === header.kid)
  if (!jwk) jwk = (await hubKeys(issuer, true)).find((k) => k.kid === header.kid)
  if (!jwk) throw new Error('unknown key')
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
  if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlBytes(s), enc.encode(`${h}.${p}`)))) throw new Error('signature')
  const claims = decodeJson<Record<string, any>>(p)
  const now = Math.floor(Date.now() / 1000)
  if (claims.iss !== issuer) throw new Error('issuer')
  if (claims.aud !== env.ARSELA_CLIENT_ID) throw new Error('audience')
  if (typeof claims.exp !== 'number' || claims.exp < now - 60) throw new Error('expired')
  if (claims.nonce !== nonce) throw new Error('nonce')
  if (typeof claims.email !== 'string' || !claims.email) throw new Error('email')
  return claims as { email: string; sub: string }
}

// ---- Routes under /api/auth ----

export const auth = new Hono<{ Bindings: Bindings; Variables: Vars }>()

const loginError = (c: Context, code: string) => c.redirect(`/#/login?sso_error=${encodeURIComponent(code)}`, 302)

auth.get('/arsela/start', async (c) => {
  if (!ssoEnabled(c.env)) return loginError(c, 'not_configured')
  const state = random()
  const nonce = random()
  const verifier = random(48)
  const challenge = b64url(await crypto.subtle.digest('SHA-256', enc.encode(verifier)))
  setCookie(c, STATE_COOKIE, await seal(c.env, 'state', { state, nonce, verifier, exp: Date.now() + 10 * 60_000 }), '/api/auth/arsela', 600)
  const u = new URL(`${issuerOf(c.env)}/oauth/authorize`)
  u.search = new URLSearchParams({
    response_type: 'code',
    client_id: c.env.ARSELA_CLIENT_ID!,
    redirect_uri: callbackUrl(c.req.url),
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString()
  return c.redirect(u.toString(), 302)
})

auth.get('/arsela/callback', async (c) => {
  if (!ssoEnabled(c.env)) return loginError(c, 'not_configured')
  const saved = await unseal<{ state: string; nonce: string; verifier: string; exp: number }>(c.env, 'state', readCookie(c.req.header('Cookie'), STATE_COOKIE))
  setCookie(c, STATE_COOKIE, '', '/api/auth/arsela', 0) // one use
  if (!saved || c.req.query('state') !== saved.state) return loginError(c, 'expired')
  if (c.req.query('iss') && c.req.query('iss') !== issuerOf(c.env)) return loginError(c, 'failed')
  const err = c.req.query('error')
  if (err) return loginError(c, err === 'access_denied' ? 'no_access' : 'failed')
  const code = c.req.query('code')
  if (!code) return loginError(c, 'failed')

  let claims: { email: string }
  try {
    const res = await fetch(`${issuerOf(c.env)}/oauth/token`, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        accept: 'application/json',
        authorization: `Basic ${btoa(`${encodeURIComponent(c.env.ARSELA_CLIENT_ID!)}:${encodeURIComponent(c.env.ARSELA_CLIENT_SECRET!)}`)}`,
      },
      body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: callbackUrl(c.req.url), code_verifier: saved.verifier }),
    })
    const json = (await res.json().catch(() => ({}))) as { id_token?: string; error?: string }
    if (!res.ok || !json.id_token) return loginError(c, json.error === 'invalid_grant' ? 'no_access' : 'failed')
    claims = await verifyIdToken(json.id_token, c.env, saved.nonce)
  } catch (e) {
    console.error('Sign in with Arsela failed', e)
    return loginError(c, 'failed')
  }

  const { user, reason } = activeUser(await loadState(c.env.DB), claims.email)
  if (!user) return loginError(c, reason)
  setCookie(c, SESSION_COOKIE, await seal(c.env, 'session', { email: user.email, exp: Date.now() + SESSION_SECONDS * 1000 }), '/', SESSION_SECONDS)
  return c.redirect('/#/dataimports', 302)
})

/** Who is signed in (the page asks this on load). */
auth.get('/me', requireUser, (c) => {
  const u = c.get('user')
  return c.json({ user: { email: u.email, name: u.name ?? u.email, title: u.title ?? '', role: u.permissionRole ?? 'employee' } })
})

auth.post('/logout', requireAppHeader, (c) => {
  setCookie(c, SESSION_COOKIE, '', '/', 0)
  return c.json({ ok: true })
})
