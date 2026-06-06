'use client'

import { useState, useEffect } from 'react'
import { USUARIOS, BARRIOS_CLIENTES, PASSWORD, TOKEN_MAP, Autorizacion, Tipo, BarrioCliente } from './data'

// ─── Types ───────────────────────────────────────────────────────────────────

type Estado = 'activas' | 'vencidas'
type Franja = 'ahora' | 'manana' | 'tarde' | 'noche' | 'personalizado'

// ─── Helpers ─────────────────────────────────────────────────────────────────

const FRANJAS = [
  { key: 'ahora'         as Franja, label: 'Ahora'                   },
  { key: 'manana'        as Franja, label: 'Mañana',  sub: '06–12hs' },
  { key: 'tarde'         as Franja, label: 'Tarde',   sub: '12–18hs' },
  { key: 'noche'         as Franja, label: 'Noche',   sub: '18–24hs' },
  { key: 'personalizado' as Franja, label: 'Custom'                  },
]

const FRANJA_RANGES: Record<Exclude<Franja, 'ahora' | 'personalizado'>, { desde: number; hasta: number }> = {
  manana: { desde: 6 * 60,  hasta: 12 * 60 },
  tarde:  { desde: 12 * 60, hasta: 18 * 60 },
  noche:  { desde: 18 * 60, hasta: 24 * 60 },
}

const TIPO_STYLE: Record<Tipo, { label: string; classes: string }> = {
  visita:    { label: 'Visita',    classes: 'bg-blue-50 text-blue-600 ring-1 ring-blue-100 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-800'         },
  proveedor: { label: 'Proveedor', classes: 'bg-amber-50 text-amber-600 ring-1 ring-amber-100 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800'   },
  delivery:  { label: 'Delivery',  classes: 'bg-violet-50 text-violet-600 ring-1 ring-violet-100 dark:bg-violet-950 dark:text-violet-300 dark:ring-violet-800' },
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

function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

// ─── Dark mode toggle button ──────────────────────────────────────────────────

function DarkToggle({ isDark, toggle }: { isDark: boolean; toggle: () => void }) {
  return (
    <button
      onClick={toggle}
      title={isDark ? 'Modo claro' : 'Modo oscuro'}
      className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
    >
      {isDark ? (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
        </svg>
      ) : (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      )}
    </button>
  )
}

// ─── Login ───────────────────────────────────────────────────────────────────

function LoginScreen({ onLogin, tokenError, isDark, toggleDark }: {
  onLogin: (u: string) => void
  tokenError?: boolean
  isDark: boolean
  toggleDark: () => void
}) {
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(''); setLoading(true)
    setTimeout(() => {
      if (password === PASSWORD) { onLogin('superadmin') }
      else { setError('Contraseña incorrecta'); setLoading(false) }
    }, 500)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center px-4 relative">

      {/* Dark toggle top-right */}
      <div className="absolute top-4 right-4">
        <DarkToggle isDark={isDark} toggle={toggleDark} />
      </div>

      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center mb-4 shadow-lg shadow-indigo-200 dark:shadow-indigo-900">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M8 11V7a4 4 0 018 0v4m-4 4v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
            </svg>
          </div>
          <h1 className="text-gray-900 dark:text-white text-2xl font-bold tracking-tight">Acceso Joaqui</h1>
          <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Panel de administración</p>
        </div>

        {tokenError && (
          <div className="mb-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-2xl px-4 py-3 text-center">
            <p className="text-red-600 dark:text-red-400 text-sm font-medium">Token inválido o expirado</p>
            <p className="text-red-400 dark:text-red-500 text-xs mt-0.5">Solicitá un nuevo enlace de acceso</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <label className="block text-gray-700 dark:text-gray-300 text-sm font-medium mb-1.5">Contraseña</label>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••" autoComplete="current-password" autoFocus
              className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition"
            />
          </div>
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          <button
            type="submit" disabled={loading || !password}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white font-semibold text-sm transition cursor-pointer disabled:cursor-not-allowed shadow-sm"
          >
            {loading ? 'Verificando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  )
}

// ─── SuperAdmin ───────────────────────────────────────────────────────────────

const ESTADO_BARRIO: Record<BarrioCliente['estado'], { label: string; classes: string }> = {
  activo:     { label: 'Activo',     classes: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:ring-emerald-800' },
  onboarding: { label: 'Onboarding', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950 dark:text-amber-400 dark:ring-amber-800'           },
  inactivo:   { label: 'Inactivo',   classes: 'bg-gray-100 text-gray-500 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-500 dark:ring-gray-700'                 },
}

const ADMIN_PASSWORD = '1234'

type CsvRow = { nombre: string; telefono: string; lote: string; barrio: string }
type ModalStage = 'password' | 'upload' | 'preview' | 'success'

function CsvImportModal({ onClose }: { onClose: () => void }) {
  const [stage,    setStage]    = useState<ModalStage>('password')
  const [pass,     setPass]     = useState('')
  const [passErr,  setPassErr]  = useState(false)
  const [rows,     setRows]     = useState<CsvRow[]>([])
  const [fileName, setFileName] = useState('')
  const [dragging, setDragging] = useState(false)

  function handlePassword(e: React.FormEvent) {
    e.preventDefault()
    if (pass === ADMIN_PASSWORD) { setPassErr(false); setStage('upload') }
    else { setPassErr(true) }
  }

  function parseCsv(text: string): CsvRow[] {
    const lines = text.trim().split('\n').filter(Boolean)
    const start = lines[0].toLowerCase().includes('nombre') ? 1 : 0
    return lines.slice(start).map(line => {
      const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''))
      return { nombre: cols[0] ?? '', telefono: cols[1] ?? '', lote: cols[2] ?? '', barrio: cols[3] ?? '' }
    }).filter(r => r.nombre)
  }

  function handleFile(file: File) {
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = e => { setRows(parseCsv(e.target?.result as string)); setStage('preview') }
    reader.readAsText(file)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault(); setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-gray-100 dark:border-gray-800">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center">
              <svg className="w-4 h-4 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
              </svg>
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white text-sm">Importar CSV de Residentes</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                {stage === 'password' && 'Verificación requerida'}
                {stage === 'upload'   && 'Seleccioná el archivo'}
                {stage === 'preview'  && `${rows.length} residentes encontrados`}
                {stage === 'success'  && 'Importación completada'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-300 dark:text-gray-600 hover:text-gray-500 dark:hover:text-gray-400 transition cursor-pointer">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {stage === 'password' && (
          <form onSubmit={handlePassword} className="px-5 py-5 space-y-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Esta acción requiere contraseña de administrador.</p>
            <div>
              <label className="block text-gray-700 dark:text-gray-300 text-sm font-medium mb-1.5">Contraseña de admin</label>
              <input
                type="password" value={pass} onChange={e => { setPass(e.target.value); setPassErr(false) }}
                placeholder="••••" autoFocus
                className={`w-full px-4 py-2.5 rounded-xl border text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition ${
                  passErr
                    ? 'border-red-300 bg-red-50 dark:bg-red-950 dark:border-red-800'
                    : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800'
                }`}
              />
              {passErr && <p className="text-red-500 text-xs mt-1.5">Contraseña incorrecta</p>}
            </div>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer">
                Cancelar
              </button>
              <button type="submit" disabled={!pass}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed">
                Confirmar
              </button>
            </div>
          </form>
        )}

        {stage === 'upload' && (
          <div className="px-5 py-5 space-y-4">
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Columnas esperadas:{' '}
              <span className="font-mono bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-1.5 py-0.5 rounded">
                nombre, telefono, lote, barrio
              </span>
            </p>
            <div
              onDragOver={e => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl px-6 py-10 text-center transition-colors ${
                dragging
                  ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Arrastrá el archivo acá</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 mb-4">o hacé click para seleccionar</p>
              <label className="inline-block px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition">
                Seleccionar CSV
                <input type="file" accept=".csv,text/csv" className="hidden"
                  onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]) }} />
              </label>
            </div>
            <button onClick={onClose}
              className="w-full py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer">
              Cancelar
            </button>
          </div>
        )}

        {stage === 'preview' && (
          <div className="px-5 py-5 space-y-4">
            <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl px-3 py-2">
              <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span className="text-xs text-gray-600 dark:text-gray-400 font-medium truncate flex-1">{fileName}</span>
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{rows.length} filas</span>
            </div>
            <div className="max-h-52 overflow-y-auto rounded-xl border border-gray-100 dark:border-gray-800 divide-y divide-gray-50 dark:divide-gray-800">
              {rows.slice(0, 50).map((r, i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="w-5 h-5 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-xs text-gray-400 font-mono flex-shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{r.nombre}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{r.lote} · {r.barrio} · {r.telefono}</p>
                  </div>
                </div>
              ))}
              {rows.length > 50 && (
                <div className="px-3 py-2 text-xs text-gray-400 text-center">+{rows.length - 50} más...</div>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setStage('upload')}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer">
                Cambiar archivo
              </button>
              <button onClick={() => setStage('success')}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition cursor-pointer">
                Importar {rows.length} residentes
              </button>
            </div>
          </div>
        )}

        {stage === 'success' && (
          <div className="px-5 py-10 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="font-semibold text-gray-900 dark:text-white">Importación exitosa</p>
            <p className="text-sm text-gray-400 dark:text-gray-500">{rows.length} residentes importados correctamente</p>
            <button onClick={onClose}
              className="mt-2 w-full py-2.5 rounded-xl bg-gray-900 dark:bg-gray-700 hover:bg-gray-700 dark:hover:bg-gray-600 text-white text-sm font-semibold transition cursor-pointer">
              Cerrar
            </button>
          </div>
        )}

      </div>
    </div>
  )
}

// ─── SuperAdmin Panel ─────────────────────────────────────────────────────────

function SuperAdminPanel({ onLogout, isDark, toggleDark }: { onLogout: () => void; isDark: boolean; toggleDark: () => void }) {
  const totalResidentes = BARRIOS_CLIENTES.reduce((s, b) => s + b.residentes, 0)
  const totalAuthHoy    = BARRIOS_CLIENTES.reduce((s, b) => s + b.autorizacionesHoy, 0)
  const totalActivos    = BARRIOS_CLIENTES.filter(b => b.estado === 'activo').length

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-5 py-3.5">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 018 0v4m-4 4v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">Joaqui</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">Super Admin</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <DarkToggle isDark={isDark} toggle={toggleDark} />
            <button onClick={onLogout}
              className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition cursor-pointer px-3 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Barrios activos', value: totalActivos    },
            { label: 'Residentes',      value: totalResidentes },
            { label: 'Auth. hoy',       value: totalAuthHoy    },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-4">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-600 uppercase tracking-wider mb-3">Barrios clientes</p>
          <div className="space-y-2">
            {BARRIOS_CLIENTES.map(b => {
              const s = ESTADO_BARRIO[b.estado]
              return (
                <div key={b.id} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm px-4 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 dark:text-white truncate">{b.nombre}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Cliente desde {b.clienteDesde}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.classes}`}>{s.label}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                        {b.plan}
                      </span>
                    </div>
                  </div>
                  {b.estado !== 'onboarding' && (
                    <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-50 dark:border-gray-800">
                      <span className="text-xs text-gray-500 dark:text-gray-400">{b.residentes} residentes</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">{b.autorizacionesHoy} auth. hoy</span>
                    </div>
                  )}
                  {b.estado === 'onboarding' && (
                    <div className="mt-3 pt-3 border-t border-gray-50 dark:border-gray-800">
                      <p className="text-xs text-amber-500">En proceso de configuración</p>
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

// ─── Panel Admin (Guardia) ────────────────────────────────────────────────────

function GuardiaPanel({ usuario, onLogout, isDark, toggleDark }: {
  usuario: string
  onLogout: () => void
  isDark: boolean
  toggleDark: () => void
}) {
  const [now,          setNow]          = useState(new Date())
  const [estado,       setEstado]       = useState<Estado>('activas')
  const [franja,       setFranja]       = useState<Franja>('ahora')
  const [search,       setSearch]       = useState('')
  const [customDesde,  setCustomDesde]  = useState('08:00')
  const [customHasta,  setCustomHasta]  = useState('18:00')
  const [showCsvModal,   setShowCsvModal]   = useState(false)
  const [manualVencidas, setManualVencidas] = useState<Set<string>>(new Set())
  const [confirmId,      setConfirmId]      = useState<string | null>(null)

  const data = USUARIOS[usuario]

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])

  const marcarEntrada = (id: string) => {
    setManualVencidas(prev => new Set(prev).add(id))
    setConfirmId(null)
  }

  const confirmando = confirmId ? (data.autorizaciones ?? []).find(a => a.id === confirmId) : null

  const lista = (data.autorizaciones ?? [])
    .filter(a => {
      if (manualVencidas.has(a.id)) return estado === 'vencidas'
      return matchesEstado(a, estado, now)
    })
    .filter(a => matchesFranja(a, franja, now, { desde: customDesde, hasta: customHasta }))
    .filter(a => {
      const q = normalize(search)
      return !q || normalize(a.nombre_visitante).includes(q) || normalize(a.unidad).includes(q)
    })
    .sort((a, b) => toMin(a.hora_desde) - toMin(b.hora_desde))

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {showCsvModal && <CsvImportModal onClose={() => setShowCsvModal(false)} />}

      {confirmando && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={() => setConfirmId(null)}>
          <div className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-3xl shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}>
            <div className="bg-emerald-500 px-6 pt-8 pb-6 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mb-4">
                <svg className="w-9 h-9 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white">¿Registrar entrada?</h2>
              <p className="text-emerald-100 text-sm mt-1">Esta acción marcará la autorización como ingresada</p>
            </div>
            <div className="px-6 py-5">
              <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl px-4 py-3.5 mb-5">
                <p className="font-semibold text-gray-900 dark:text-white text-base">{confirmando.nombre_visitante}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                  {confirmando.unidad}<span className="mx-1.5">·</span>{confirmando.vecino_nombre}
                </p>
                <p className="text-xs font-mono text-gray-500 dark:text-gray-400 mt-1.5">
                  {confirmando.hora_desde} — {confirmando.hora_hasta}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmId(null)}
                  className="flex-1 py-3 rounded-2xl text-sm font-semibold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition cursor-pointer">
                  Cancelar
                </button>
                <button
                  onClick={() => marcarEntrada(confirmando.id)}
                  className="flex-1 py-3 rounded-2xl text-sm font-bold bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white shadow-sm shadow-emerald-200 dark:shadow-emerald-900 transition cursor-pointer">
                  Confirmar entrada
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-5 py-3.5">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400 dark:text-gray-500 capitalize">{formatFecha(now)}</p>
            <h1 className="text-base font-bold text-gray-900 dark:text-white leading-tight mt-0.5">{data.barrio}</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="text-2xl font-mono font-bold text-gray-900 dark:text-white tabular-nums">{formatHora(now)}</p>
              <span className="inline-flex items-center gap-1 text-xs text-emerald-500 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                En línea
              </span>
            </div>
            <DarkToggle isDark={isDark} toggle={toggleDark} />
            <button onClick={onLogout}
              className="p-2 rounded-xl text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-4 space-y-3">

        <div className="relative">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 dark:text-gray-600 pointer-events-none"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text" placeholder="Buscar por nombre o unidad..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm shadow-sm transition"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['activas', 'vencidas'] as Estado[]).map(e => (
            <button key={e} onClick={() => setEstado(e)}
              className={`py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                estado === e
                  ? e === 'vencidas'
                    ? 'bg-red-500 text-white shadow-sm'
                    : 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}>
              {e === 'activas' ? 'Activas' : 'Vencidas'}
            </button>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FRANJAS.map(({ key, label, sub }) => (
            <button key={key} onClick={() => setFranja(key)}
              className={`flex-shrink-0 flex flex-col items-center px-3.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                franja === key
                  ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm'
                  : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}>
              <span>{label}</span>
              {sub && <span className="text-xs opacity-60 mt-0.5">{sub}</span>}
            </button>
          ))}
        </div>

        {franja === 'personalizado' && (
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl px-4 py-3.5 shadow-sm">
            <p className="text-xs text-gray-400 dark:text-gray-500 font-medium mb-3">Horario personalizado</p>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <label className="block text-xs text-gray-400 dark:text-gray-500 mb-1">Desde</label>
                <input type="time" value={customDesde} onChange={e => setCustomDesde(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <span className="text-gray-200 dark:text-gray-700 mt-4">—</span>
              <div className="flex-1">
                <label className="block text-xs text-gray-400 dark:text-gray-500 mb-1">Hasta</label>
                <input type="time" value={customHasta} onChange={e => setCustomHasta(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
            </div>
          </div>
        )}

        <button onClick={() => setShowCsvModal(true)}
          className="w-full flex items-center gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer text-left">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-indigo-500 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-800 dark:text-white">Importar CSV de Residentes</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">Cargá masivamente desde un archivo .csv</p>
          </div>
          <svg className="w-4 h-4 text-gray-300 dark:text-gray-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>

        <p className="text-xs text-gray-400 dark:text-gray-600 px-1">
          {lista.length === 0 ? 'Sin resultados' : `${lista.length} autorización${lista.length !== 1 ? 'es' : ''}`}
        </p>

        {lista.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-300 dark:text-gray-700">
            <svg className="w-10 h-10 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 018 0v4m-4 4v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
            </svg>
            <p className="text-sm">Sin autorizaciones para este filtro</p>
          </div>
        ) : (
          <div className="space-y-2">
            {lista.map(a => {
              const entro   = manualVencidas.has(a.id)
              const vencida = entro || toMin(a.hora_hasta) < nowMin(now)
              const activa  = !vencida && toMin(a.hora_desde) <= nowMin(now)
              const tipo    = TIPO_STYLE[a.tipo]
              return (
                <div key={a.id}
                  className={`bg-white dark:bg-gray-900 rounded-2xl border shadow-sm px-4 py-3.5 flex items-start gap-3 transition ${
                    entro
                      ? 'border-emerald-100 dark:border-emerald-900 opacity-60'
                      : vencida
                        ? 'border-gray-100 dark:border-gray-800 opacity-50'
                        : activa
                          ? 'border-indigo-200 dark:border-indigo-800 ring-1 ring-indigo-100 dark:ring-indigo-900'
                          : 'border-gray-100 dark:border-gray-800'
                  }`}>
                  <div className={`mt-2 w-2 h-2 rounded-full flex-shrink-0 ${
                    entro ? 'bg-emerald-400' : vencida ? 'bg-gray-300 dark:bg-gray-700' : activa ? 'bg-indigo-400' : 'bg-gray-200 dark:bg-gray-700'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`font-semibold text-sm leading-snug truncate ${vencida ? 'text-gray-400 dark:text-gray-600' : 'text-gray-900 dark:text-white'}`}>
                        {a.nombre_visitante}
                      </p>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {entro ? (
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                            Entró ✓
                          </span>
                        ) : vencida ? (
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600">
                            Vencida
                          </span>
                        ) : null}
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${tipo.classes}`}>
                          {tipo.label}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">
                      {a.unidad}<span className="mx-1.5">·</span>{a.vecino_nombre}
                    </p>
                    <p className="text-xs font-mono text-gray-600 dark:text-gray-400 mt-1.5 font-medium">
                      {a.hora_desde} — {a.hora_hasta}
                    </p>
                  </div>
                  {!vencida && (
                    <button
                      onClick={() => setConfirmId(a.id)}
                      title="Registrar entrada"
                      className="self-center flex-shrink-0 flex flex-col items-center justify-center gap-1 px-3 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white shadow-md shadow-emerald-200 dark:shadow-emerald-900/50 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                  )}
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
  const [usuario,    setUsuario]    = useState<string | null>(null)
  const [hydrated,   setHydrated]   = useState(false)
  const [tokenError, setTokenError] = useState(false)
  const [isDark,     setIsDark]     = useState(false)

  useEffect(() => {
    // Dark mode preference
    const savedTheme = localStorage.getItem('theme')
    if (savedTheme === 'dark') {
      setIsDark(true)
      document.documentElement.classList.add('dark')
    }

    // Auth
    const params = new URLSearchParams(window.location.search)
    const token  = params.get('token')

    if (token) {
      const userId = TOKEN_MAP[token]
      if (userId) {
        localStorage.setItem('guardia_usuario', userId)
        setUsuario(userId)
      } else {
        setTokenError(true)
      }
    } else {
      const saved = localStorage.getItem('guardia_usuario')
      if (saved && USUARIOS[saved]) setUsuario(saved)
    }
    setHydrated(true)
  }, [])

  function toggleDark() {
    const next = !isDark
    setIsDark(next)
    if (next) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }

  function handleLogin(u: string) { localStorage.setItem('guardia_usuario', u); setUsuario(u) }
  function handleLogout()         { localStorage.removeItem('guardia_usuario'); setUsuario(null) }

  if (!hydrated) return null
  if (!usuario)  return <LoginScreen onLogin={handleLogin} tokenError={tokenError} isDark={isDark} toggleDark={toggleDark} />

  const role = USUARIOS[usuario].role
  if (role === 'superadmin') return <SuperAdminPanel onLogout={handleLogout} isDark={isDark} toggleDark={toggleDark} />
  return <GuardiaPanel usuario={usuario} onLogout={handleLogout} isDark={isDark} toggleDark={toggleDark} />
}
