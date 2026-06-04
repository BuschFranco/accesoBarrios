'use client'

import { useState, useEffect } from 'react'
import { USUARIOS, BARRIOS_CLIENTES, PASSWORD, Autorizacion, Tipo, BarrioCliente } from './data'

// ─── Types ───────────────────────────────────────────────────────────────────

type Estado = 'activas' | 'vencidas'
type Franja = 'ahora' | 'manana' | 'tarde' | 'noche' | 'personalizado'

// ─── Helpers ─────────────────────────────────────────────────────────────────

const FRANJAS = [
  { key: 'ahora'        as Franja, label: 'Ahora'        },
  { key: 'manana'       as Franja, label: 'Mañana',   sub: '06–12hs' },
  { key: 'tarde'        as Franja, label: 'Tarde',    sub: '12–18hs' },
  { key: 'noche'        as Franja, label: 'Noche',    sub: '18–24hs' },
  { key: 'personalizado'as Franja, label: 'Personalizado' },
]

const FRANJA_RANGES: Record<Exclude<Franja, 'ahora' | 'personalizado'>, { desde: number; hasta: number }> = {
  manana: { desde: 6 * 60,  hasta: 12 * 60 },
  tarde:  { desde: 12 * 60, hasta: 18 * 60 },
  noche:  { desde: 18 * 60, hasta: 24 * 60 },
}

const TIPO_STYLE: Record<Tipo, { label: string; classes: string }> = {
  visita:    { label: 'Visita',    classes: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'   },
  proveedor: { label: 'Proveedor', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  delivery:  { label: 'Delivery',  classes: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
}

function toMin(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
function nowMin(d: Date) { return d.getHours() * 60 + d.getMinutes() }

function currentFranjaRange(now: Date) {
  const n = nowMin(now)
  if (n < 12 * 60) return FRANJA_RANGES.manana
  if (n < 18 * 60) return FRANJA_RANGES.tarde
  return FRANJA_RANGES.noche
}

function matchesEstado(a: Autorizacion, estado: Estado, now: Date) {
  const hasta = toMin(a.hora_hasta)
  return estado === 'activas' ? hasta >= nowMin(now) : hasta < nowMin(now)
}

function matchesFranja(a: Autorizacion, franja: Franja, now: Date, custom?: { desde: string; hasta: string }) {
  const desdeAuto = toMin(a.hora_desde)
  if (franja === 'ahora') {
    const r = currentFranjaRange(now)
    return desdeAuto >= r.desde && desdeAuto < r.hasta
  }
  if (franja === 'personalizado') {
    if (!custom) return false
    return desdeAuto >= toMin(custom.desde) && desdeAuto < toMin(custom.hasta)
  }
  const r = FRANJA_RANGES[franja]
  return desdeAuto >= r.desde && desdeAuto < r.hasta
}

function formatFecha(d: Date) {
  return d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
}
function formatHora(d: Date) {
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
}

// ─── Login ───────────────────────────────────────────────────────────────────

function LoginScreen({ onLogin }: { onLogin: (u: string) => void }) {
  const [usuario,  setUsuario]  = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(''); setLoading(true)
    setTimeout(() => {
      const u = usuario.trim().toLowerCase()
      if (USUARIOS[u] && password === PASSWORD) { onLogin(u) }
      else { setError('Usuario o contraseña incorrectos'); setLoading(false) }
    }, 500)
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-4 shadow-lg">
            <svg className="w-7 h-7 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <h1 className="text-white text-2xl font-bold tracking-tight">Acceso Joaqui</h1>
          <p className="text-slate-400 text-sm mt-1">Panel de acceso</p>
        </div>
        <form onSubmit={handleSubmit} className="bg-slate-800 border border-slate-700 rounded-2xl p-6 shadow-xl space-y-4">
          <div>
            <label className="block text-slate-300 text-sm font-medium mb-1.5">Usuario</label>
            <input type="text" value={usuario} onChange={e => setUsuario(e.target.value)}
              placeholder="admin1" autoComplete="username"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-600 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm" />
          </div>
          <div>
            <label className="block text-slate-300 text-sm font-medium mb-1.5">Contraseña</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••" autoComplete="current-password"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-600 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm" />
          </div>
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
          <button type="submit" disabled={loading || !usuario || !password}
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-600 disabled:text-slate-400 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed">
            {loading ? 'Verificando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  )
}

// ─── SuperAdmin ───────────────────────────────────────────────────────────────

const ESTADO_BARRIO: Record<BarrioCliente['estado'], { label: string; classes: string }> = {
  activo:     { label: 'Activo',     classes: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  onboarding: { label: 'Onboarding', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'       },
  inactivo:   { label: 'Inactivo',   classes: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'      },
}

function SuperAdminPanel({ onLogout }: { onLogout: () => void }) {
  const totalResidentes = BARRIOS_CLIENTES.reduce((s, b) => s + b.residentes, 0)
  const totalAuthHoy    = BARRIOS_CLIENTES.reduce((s, b) => s + b.autorizacionesHoy, 0)
  const totalActivos    = BARRIOS_CLIENTES.filter(b => b.estado === 'activo').length

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-slate-900 text-white px-5 py-4 shadow-lg">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 tracking-wide uppercase">Acceso Joaqui</p>
            <h1 className="text-lg font-bold mt-0.5">Super Admin</h1>
          </div>
          <button onClick={onLogout} title="Cerrar sesión"
            className="text-slate-400 hover:text-white transition-colors cursor-pointer">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-5">

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Barrios activos',   value: totalActivos,    icon: '🏘️' },
            { label: 'Residentes',        value: totalResidentes, icon: '👥' },
            { label: 'Auth. hoy',         value: totalAuthHoy,    icon: '🔐' },
          ].map(({ label, value, icon }) => (
            <div key={label} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 text-center">
              <p className="text-2xl mb-1">{icon}</p>
              <p className="text-2xl font-bold text-slate-900">{value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Barrios */}
        <div>
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-1 mb-3">
            Barrios clientes
          </h2>
          <div className="space-y-2.5">
            {BARRIOS_CLIENTES.map(b => {
              const estadoStyle = ESTADO_BARRIO[b.estado]
              return (
                <div key={b.id} className="bg-white rounded-xl border border-slate-200 shadow-sm px-4 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{b.nombre}</p>
                      <p className="text-xs text-slate-400 mt-0.5">Cliente desde {b.clienteDesde}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${estadoStyle.classes}`}>
                        {estadoStyle.label}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-slate-100 text-slate-600 ring-1 ring-slate-200">
                        {b.plan}
                      </span>
                    </div>
                  </div>
                  {b.estado !== 'onboarding' && (
                    <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100">
                      <span className="text-sm text-slate-600 flex items-center gap-1.5">
                        <span className="text-slate-400">👥</span> {b.residentes} residentes
                      </span>
                      <span className="text-sm text-slate-600 flex items-center gap-1.5">
                        <span className="text-slate-400">🔐</span> {b.autorizacionesHoy} hoy
                      </span>
                    </div>
                  )}
                  {b.estado === 'onboarding' && (
                    <div className="mt-3 pt-3 border-t border-slate-100">
                      <p className="text-xs text-amber-600">En proceso de configuración</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </main>
    </div>
  )
}

// ─── Panel guardia ────────────────────────────────────────────────────────────

function GuardiaPanel({ usuario, onLogout }: { usuario: string; onLogout: () => void }) {
  const [now, setNow]               = useState(new Date())
  const [estado, setEstado]         = useState<Estado>('activas')
  const [franja, setFranja]         = useState<Franja>('ahora')
  const [search, setSearch]         = useState('')
  const [customDesde, setCustomDesde] = useState('08:00')
  const [customHasta, setCustomHasta] = useState('18:00')

  const data = USUARIOS[usuario]

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])

  const lista = (data.autorizaciones ?? [])
    .filter(a => matchesEstado(a, estado, now))
    .filter(a => matchesFranja(a, franja, now, { desde: customDesde, hasta: customHasta }))
    .filter(a => {
      const q = search.toLowerCase()
      return !q || a.nombre_visitante.toLowerCase().includes(q) || a.unidad.toLowerCase().includes(q)
    })
    .sort((a, b) => toMin(a.hora_desde) - toMin(b.hora_desde))

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-slate-900 text-white px-5 py-4 shadow-lg">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 capitalize tracking-wide">{formatFecha(now)}</p>
            <h1 className="text-lg font-bold leading-tight mt-0.5">{data.barrio}</h1>
          </div>
          <div className="flex items-end gap-4">
            <div className="text-right">
              <p className="text-3xl font-mono font-bold tabular-nums">{formatHora(now)}</p>
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Guardia activa
              </span>
            </div>
            <button onClick={onLogout} title="Cerrar sesión"
              className="text-slate-400 hover:text-white transition-colors pb-1 cursor-pointer">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-5 space-y-3">

        {/* Search */}
        <div className="relative">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" placeholder="Buscar por nombre o unidad..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 text-sm" />
        </div>

        {/* Estado */}
        <div className="grid grid-cols-2 gap-2">
          {(['activas', 'vencidas'] as Estado[]).map(e => (
            <button key={e} onClick={() => setEstado(e)}
              className={`py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 cursor-pointer capitalize ${
                estado === e
                  ? e === 'vencidas'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-emerald-600 text-white shadow-md'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}>
              {e === 'activas' ? '✅ Activas' : '🔴 Vencidas'}
            </button>
          ))}
        </div>

        {/* Franja — scroll horizontal */}
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FRANJAS.map(({ key, label, sub }) => (
            <button key={key} onClick={() => setFranja(key)}
              className={`flex-shrink-0 flex flex-col items-center px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer ${
                franja === key
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}>
              <span>{label}</span>
              {sub && <span className={`text-xs mt-0.5 ${franja === key ? 'text-slate-400' : 'text-slate-400'}`}>{sub}</span>}
            </button>
          ))}
        </div>

        {/* Time picker personalizado */}
        {franja === 'personalizado' && (
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5 shadow-sm">
            <p className="text-xs text-slate-500 font-medium mb-3">Margen de horario personalizado</p>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <label className="block text-xs text-slate-400 mb-1">Desde</label>
                <input type="time" value={customDesde} onChange={e => setCustomDesde(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-800 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-400" />
              </div>
              <div className="text-slate-300 mt-4">—</div>
              <div className="flex-1">
                <label className="block text-xs text-slate-400 mb-1">Hasta</label>
                <input type="time" value={customHasta} onChange={e => setCustomHasta(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-800 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-400" />
              </div>
            </div>
          </div>
        )}

        {/* Count */}
        <p className="text-xs text-slate-500 px-1">
          {lista.length === 0 ? 'Sin resultados' : `${lista.length} autorización${lista.length !== 1 ? 'es' : ''}`}
        </p>

        {/* Cards */}
        {lista.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <span className="text-5xl mb-3">{estado === 'vencidas' ? '✅' : '🔒'}</span>
            <p className="text-sm">Sin autorizaciones para esta combinación de filtros</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {lista.map(a => {
              const vencida = toMin(a.hora_hasta) < nowMin(now)
              const activa  = !vencida && toMin(a.hora_desde) <= nowMin(now)
              const tipo    = TIPO_STYLE[a.tipo]
              return (
                <div key={a.id} className={`bg-white rounded-xl border shadow-sm px-4 py-3.5 flex items-start gap-3 ${
                  vencida ? 'border-slate-200 opacity-60' : activa ? 'border-emerald-300' : 'border-slate-200'
                }`}>
                  <div className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${
                    vencida ? 'bg-red-400' : activa ? 'bg-emerald-400' : 'bg-slate-300'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`font-semibold leading-snug truncate ${vencida ? 'text-slate-500' : 'text-slate-900'}`}>
                        {a.nombre_visitante}
                      </p>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {vencida && (
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-red-50 text-red-500 ring-1 ring-red-200">
                            Vencida
                          </span>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${tipo.classes}`}>
                          {tipo.label}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5 truncate">
                      {a.unidad}<span className="mx-1.5 text-slate-300">·</span>{a.vecino_nombre}
                    </p>
                    <p className="text-sm font-mono text-slate-700 mt-1.5 font-medium">
                      {a.hora_desde} — {a.hora_hasta}hs
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function GuardiaPage() {
  const [usuario,  setUsuario]  = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('guardia_usuario')
    if (saved && USUARIOS[saved]) setUsuario(saved)
    setHydrated(true)
  }, [])

  function handleLogin(u: string)  { localStorage.setItem('guardia_usuario', u); setUsuario(u) }
  function handleLogout()          { localStorage.removeItem('guardia_usuario'); setUsuario(null) }

  if (!hydrated) return null
  if (!usuario)  return <LoginScreen onLogin={handleLogin} />

  const role = USUARIOS[usuario].role
  if (role === 'superadmin') return <SuperAdminPanel onLogout={handleLogout} />
  return <GuardiaPanel usuario={usuario} onLogout={handleLogout} />
}
