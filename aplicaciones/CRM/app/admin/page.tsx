'use client'

import { useState, useEffect, useRef } from 'react'
import { USUARIOS, BARRIOS_CLIENTES, PASSWORD, TOKEN_MAP, Autorizacion, Tipo, BarrioCliente } from './data'

// ─── Types ───────────────────────────────────────────────────────────────────

/** Situación de una autorización respecto de la hora actual. */
type Situacion = 'ahora' | 'proxima' | 'entro' | 'vencida'
type Franja = 'todo' | 'manana' | 'tarde' | 'noche' | 'personalizado'

// ─── Helpers ─────────────────────────────────────────────────────────────────

const TABS: { key: Situacion; label: string }[] = [
  { key: 'ahora',   label: 'Ahora'    },
  { key: 'proxima', label: 'Próximas' },
  { key: 'entro',   label: 'Entraron' },
  { key: 'vencida', label: 'Vencidas' },
]

const FRANJAS: { key: Franja; label: string; sub?: string }[] = [
  { key: 'todo',          label: 'Todo el día'                 },
  { key: 'manana',        label: 'Mañana',  sub: '06–12 hs'    },
  { key: 'tarde',         label: 'Tarde',   sub: '12–18 hs'    },
  { key: 'noche',         label: 'Noche',   sub: '18–24 hs'    },
  { key: 'personalizado', label: 'Otro horario'                },
]

const FRANJA_RANGES = {
  manana: { desde: 6 * 60,  hasta: 12 * 60 },
  tarde:  { desde: 12 * 60, hasta: 18 * 60 },
  noche:  { desde: 18 * 60, hasta: 24 * 60 },
}

const TIPO_STYLE: Record<Tipo, { label: string; classes: string }> = {
  visita:    { label: 'Visita',    classes: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-800'         },
  proveedor: { label: 'Proveedor', classes: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800'   },
  delivery:  { label: 'Delivery',  classes: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:ring-violet-800' },
}

function toMin(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
function nowMin(d: Date) { return d.getHours() * 60 + d.getMinutes() }

/** Tramos [desde, hasta] dentro de un día. Un rango que cruza la medianoche se parte en dos. */
function segmentos(desde: number, hasta: number): [number, number][] {
  return desde <= hasta ? [[desde, hasta]] : [[desde, 24 * 60], [0, hasta]]
}

/** ¿La autorización está vigente ahora, falta para que empiece o ya venció? */
function situacionDe(a: Autorizacion, n: number, entro: boolean): Situacion {
  if (entro) return 'entro'
  const d = toMin(a.hora_desde)
  const h = toMin(a.hora_hasta)
  if (h < d) return n >= d || n <= h ? 'ahora' : 'proxima'   // cruza la medianoche
  if (n < d) return 'proxima'
  if (n > h) return 'vencida'
  return 'ahora'
}

/** Minutos que faltan para que venza (si está vigente) o para que empiece (si es próxima). */
function minutosRestantes(a: Autorizacion, n: number, sit: Situacion) {
  const d = toMin(a.hora_desde)
  const h = toMin(a.hora_hasta)
  if (sit === 'proxima') return d - n
  return h < d && n >= d ? h + 24 * 60 - n : h - n
}

function formatDuracion(min: number) {
  if (min < 1) return 'menos de 1 min'
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

function enFranja(a: Autorizacion, franja: Franja, custom: { desde: string; hasta: string }) {
  if (franja === 'todo') return true
  const bloque = franja === 'personalizado'
    ? segmentos(toMin(custom.desde), toMin(custom.hasta))
    : [[FRANJA_RANGES[franja].desde, FRANJA_RANGES[franja].hasta] as [number, number]]
  const propios = segmentos(toMin(a.hora_desde), toMin(a.hora_hasta))
  return propios.some(([s, e]) => bloque.some(([bs, be]) => s < be && e > bs))
}

function formatFecha(d: Date) {
  const s = d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}
function formatHora(d: Date) {
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
}
function fechaKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

// ─── Icons ────────────────────────────────────────────────────────────────────

const PATHS = {
  lock:    'M8 11V7a4 4 0 018 0v4m-4 4v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z',
  check:   'M5 13l4 4L19 7',
  x:       'M6 18L18 6M6 6l12 12',
  sun:     'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z',
  moon:    'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z',
  logout:  'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
  upload:  'M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10',
  file:    'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  search:  'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  undo:    'M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6',
  chevron: 'M19 9l-7 7-7-7',
}

function Icon({ name, className = 'w-4 h-4', strokeWidth = 2 }: { name: keyof typeof PATHS; className?: string; strokeWidth?: number }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={strokeWidth} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={PATHS[name]} />
    </svg>
  )
}

// ─── Shared UI ────────────────────────────────────────────────────────────────

function DarkToggle({ isDark, toggle }: { isDark: boolean; toggle: () => void }) {
  return (
    <button
      onClick={toggle}
      aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={isDark ? 'Modo claro' : 'Modo oscuro'}
      className="p-2.5 rounded-xl text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
    >
      <Icon name={isDark ? 'sun' : 'moon'} />
    </button>
  )
}

function LogoutButton({ onLogout, withLabel = false }: { onLogout: () => void; withLabel?: boolean }) {
  return (
    <button
      onClick={onLogout}
      aria-label="Cerrar sesión"
      title="Cerrar sesión"
      className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition cursor-pointer p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800"
    >
      <Icon name="logout" />
      {withLabel && <span>Salir</span>}
    </button>
  )
}

/** Diálogo accesible: Esc para cerrar, foco atrapado dentro y devuelto al abrir/cerrar. */
function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose }, [onClose])

  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null
    const el = ref.current
    const focusables = () =>
      Array.from(el?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? [])
        .filter(x => !x.hasAttribute('disabled'))

    if (el && !el.contains(document.activeElement)) (focusables()[0] ?? el).focus()

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); return }
      if (e.key !== 'Tab') return
      const f = focusables()
      if (!f.length) return
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); previo?.focus?.() }
  }, [])

  return ref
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
      else { setError('Contraseña incorrecta. Revisá que esté bien escrita e intentá de nuevo.'); setLoading(false) }
    }, 500)
  }

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center px-4 relative">

      <div className="absolute top-4 right-4">
        <DarkToggle isDark={isDark} toggle={toggleDark} />
      </div>

      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-accent-600 flex items-center justify-center mb-4">
            <Icon name="lock" className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-gray-900 dark:text-white text-2xl font-bold tracking-tight">Accesos</h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">Panel de administración</p>
        </div>

        {tokenError && (
          <div role="alert" className="mb-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 text-center">
            <p className="text-red-700 dark:text-red-300 text-sm font-medium">Token inválido o expirado</p>
            <p className="text-red-700 dark:text-red-300 text-sm mt-0.5">Pedí un nuevo enlace de acceso a administración.</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 space-y-4">
          <div>
            <label htmlFor="login-password" className="block text-gray-800 dark:text-gray-200 text-sm font-medium mb-1.5">Contraseña</label>
            <input
              id="login-password"
              type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Tu contraseña" autoComplete="current-password" autoFocus
              aria-invalid={!!error} aria-describedby={error ? 'login-error' : undefined}
              className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 text-sm transition"
            />
          </div>
          {error && <p id="login-error" role="alert" className="text-red-700 dark:text-red-300 text-sm">{error}</p>}
          <button
            type="submit" disabled={loading || !password}
            className="w-full py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-600 dark:disabled:text-gray-400 text-white font-semibold text-sm transition cursor-pointer disabled:cursor-not-allowed"
          >
            {loading ? 'Verificando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </main>
  )
}

// ─── Importar CSV (solo superadmin) ───────────────────────────────────────────

const ESTADO_BARRIO: Record<BarrioCliente['estado'], { label: string; classes: string }> = {
  activo:     { label: 'Activo',     classes: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800' },
  onboarding: { label: 'Onboarding', classes: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800'           },
  inactivo:   { label: 'Inactivo',   classes: 'bg-gray-100 text-gray-700 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700'                 },
}

type CsvRow = { nombre: string; telefono: string; lote: string; barrio: string }
type ModalStage = 'password' | 'upload' | 'preview' | 'success'

function CsvImportModal({ onClose }: { onClose: () => void }) {
  const dialogRef = useDialog(onClose)
  const [stage,    setStage]    = useState<ModalStage>('password')
  const [pass,     setPass]     = useState('')
  const [passErr,  setPassErr]  = useState(false)
  const [rows,     setRows]     = useState<CsvRow[]>([])
  const [fileName, setFileName] = useState('')
  const [dragging, setDragging] = useState(false)

  function handlePassword(e: React.FormEvent) {
    e.preventDefault()
    if (pass === PASSWORD) { setPassErr(false); setStage('upload') }
    else { setPassErr(true) }
  }

  function parseCsv(text: string): CsvRow[] {
    const lines = text.trim().split('\n').filter(Boolean)
    if (!lines.length) return []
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

  const subtitulo =
    stage === 'password' ? 'Verificación requerida'
    : stage === 'upload' ? 'Seleccioná el archivo'
    : stage === 'preview' ? `${rows.length} residentes encontrados`
    : 'Simulación completada'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="csv-title" tabIndex={-1}
        className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-md overflow-hidden border border-gray-200 dark:border-gray-800">

        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent-50 dark:bg-accent-950 flex items-center justify-center">
              <Icon name="upload" className="w-4 h-4 text-accent-700 dark:text-accent-300" />
            </div>
            <div>
              <h2 id="csv-title" className="font-semibold text-gray-900 dark:text-white text-sm">Importar CSV de residentes</h2>
              <p className="text-xs text-gray-600 dark:text-gray-400">{subtitulo}</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Cerrar"
            className="p-2 -mr-2 rounded-lg text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer">
            <Icon name="x" className="w-5 h-5" />
          </button>
        </div>

        {stage === 'password' && (
          <form onSubmit={handlePassword} className="px-5 py-5 space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">Esta acción requiere la contraseña de administrador.</p>
            <div>
              <label htmlFor="csv-pass" className="block text-gray-800 dark:text-gray-200 text-sm font-medium mb-1.5">Contraseña de admin</label>
              <input
                id="csv-pass"
                type="password" value={pass} onChange={e => { setPass(e.target.value); setPassErr(false) }}
                placeholder="Tu contraseña" autoFocus
                aria-invalid={passErr} aria-describedby={passErr ? 'csv-pass-error' : undefined}
                className={`w-full px-4 py-2.5 rounded-xl border text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 text-sm transition ${
                  passErr
                    ? 'border-red-400 bg-red-50 dark:bg-red-950 dark:border-red-700'
                    : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800'
                }`}
              />
              {passErr && <p id="csv-pass-error" role="alert" className="text-red-700 dark:text-red-300 text-sm mt-1.5">Contraseña incorrecta. Probá de nuevo.</p>}
            </div>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer">
                Cancelar
              </button>
              <button type="submit" disabled={!pass}
                className="flex-1 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-600 dark:disabled:text-gray-400 text-white text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed">
                Confirmar
              </button>
            </div>
          </form>
        )}

        {stage === 'upload' && (
          <div className="px-5 py-5 space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Columnas esperadas:{' '}
              <span className="font-mono text-xs bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 px-1.5 py-0.5 rounded">
                nombre, telefono, lote, barrio
              </span>
            </p>
            <div
              onDragOver={e => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl px-6 py-8 text-center transition-colors ${
                dragging
                  ? 'border-accent-400 bg-accent-50 dark:bg-accent-950'
                  : 'border-gray-300 dark:border-gray-700'
              }`}
            >
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Arrastrá el archivo acá</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 mb-4">o elegilo desde tu computadora</p>
              <label className="inline-flex items-center px-4 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-sm font-semibold cursor-pointer transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-500">
                Seleccionar CSV
                <input type="file" accept=".csv,text/csv" className="sr-only"
                  onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]) }} />
              </label>
            </div>
            <button onClick={onClose}
              className="w-full py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer">
              Cancelar
            </button>
          </div>
        )}

        {stage === 'preview' && (
          <div className="px-5 py-5 space-y-4">
            <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2">
              <Icon name="file" className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
              <span className="text-sm text-gray-800 dark:text-gray-200 font-medium truncate flex-1">{fileName}</span>
              <span className="text-sm font-semibold text-accent-700 dark:text-accent-300">{rows.length} filas</span>
            </div>
            <div className="max-h-52 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
              {rows.slice(0, 50).map((r, i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="w-6 text-sm text-gray-500 dark:text-gray-400 font-mono tabular-nums flex-shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{r.nombre}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 truncate">{r.lote} · {r.barrio} · {r.telefono}</p>
                  </div>
                </div>
              ))}
              {rows.length > 50 && (
                <div className="px-3 py-2 text-sm text-gray-600 dark:text-gray-400 text-center">+{rows.length - 50} más</div>
              )}
              {rows.length === 0 && (
                <div className="px-3 py-6 text-sm text-gray-600 dark:text-gray-400 text-center">No se encontraron filas válidas. Revisá que el archivo tenga las columnas indicadas.</div>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setStage('upload')}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer">
                Cambiar archivo
              </button>
              <button onClick={() => setStage('success')} disabled={rows.length === 0}
                className="flex-1 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-600 dark:disabled:text-gray-400 text-white text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed">
                Simular importación
              </button>
            </div>
          </div>
        )}

        {stage === 'success' && (
          <div className="px-5 py-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950 flex items-center justify-center mx-auto">
              <Icon name="check" className="w-6 h-6 text-amber-700 dark:text-amber-300" />
            </div>
            <p className="font-semibold text-gray-900 dark:text-white">Importación simulada</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Se leyeron {rows.length} residentes, pero esta versión de demostración todavía no los guarda.
            </p>
            <button onClick={onClose}
              className="mt-2 w-full py-2.5 rounded-xl bg-gray-900 dark:bg-gray-100 hover:bg-gray-700 dark:hover:bg-white text-white dark:text-gray-900 text-sm font-semibold transition cursor-pointer">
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
  const [showCsvModal, setShowCsvModal] = useState(false)
  const totalResidentes = BARRIOS_CLIENTES.reduce((s, b) => s + b.residentes, 0)
  const totalAuthHoy    = BARRIOS_CLIENTES.reduce((s, b) => s + b.autorizacionesHoy, 0)
  const totalActivos    = BARRIOS_CLIENTES.filter(b => b.estado === 'activo').length

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {showCsvModal && <CsvImportModal onClose={() => setShowCsvModal(false)} />}

      <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-5 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent-600 flex items-center justify-center">
              <Icon name="lock" className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">Accesos</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">Super Admin</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <DarkToggle isDark={isDark} toggle={toggleDark} />
            <LogoutButton onLogout={onLogout} withLabel />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-4">

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Barrios clientes</h1>
            <p className="text-sm text-gray-700 dark:text-gray-300 mt-1 tabular-nums">
              {totalActivos} activos · {totalResidentes} residentes · {totalAuthHoy} autorizaciones hoy
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Cifras de demostración.</p>
          </div>
          <button onClick={() => setShowCsvModal(true)}
            className="flex-shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer">
            <Icon name="upload" />
            Importar residentes
          </button>
        </div>

        <ul className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-200 dark:divide-gray-800">
          {BARRIOS_CLIENTES.map(b => {
            const s = ESTADO_BARRIO[b.estado]
            return (
              <li key={b.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white truncate">{b.nombre}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">Cliente desde {b.clienteDesde}</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.classes}`}>{s.label}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                      {b.plan}
                    </span>
                  </div>
                </div>
                {b.estado === 'onboarding' ? (
                  <p className="text-sm text-amber-800 dark:text-amber-300 mt-2">En proceso de configuración</p>
                ) : (
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-2 tabular-nums">
                    {b.residentes} residentes · {b.autorizacionesHoy} autorizaciones hoy
                  </p>
                )}
              </li>
            )
          })}
        </ul>

      </main>
    </div>
  )
}

// ─── Panel Admin (Guardia) ────────────────────────────────────────────────────

function ConfirmEntradaModal({ a, sit, onCancel, onConfirm }: {
  a: Autorizacion
  sit: Situacion
  onCancel: () => void
  onConfirm: () => void
}) {
  const dialogRef = useDialog(onCancel)
  const antes = sit === 'proxima'
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50" onClick={onCancel}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="entrada-title" tabIndex={-1}
        className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-xl shadow-xl overflow-hidden"
        onClick={e => e.stopPropagation()}>
        <div className="px-6 pt-6 pb-2">
          <h2 id="entrada-title" className="text-xl font-bold text-gray-900 dark:text-white">¿Registrar entrada?</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Se va a marcar esta autorización como ingresada. Podés deshacerlo después.</p>
        </div>
        <div className="px-6 py-4">
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl px-4 py-3.5">
            <p className="font-semibold text-gray-900 dark:text-white text-lg leading-snug">{a.nombre_visitante}</p>
            <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">{a.unidad} · {a.vecino_nombre}</p>
            <p className="text-sm font-mono text-gray-700 dark:text-gray-300 mt-1.5 tabular-nums">{a.hora_desde} – {a.hora_hasta}</p>
          </div>
          {antes && (
            <p role="alert" className="mt-3 text-sm text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-xl px-3.5 py-2.5">
              Todavía no empezó su horario: está autorizado desde las {a.hora_desde}.
            </p>
          )}
          <div className="flex gap-3 mt-5">
            <button onClick={onCancel}
              className="flex-1 min-h-12 rounded-xl text-sm font-semibold bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 transition cursor-pointer">
              Cancelar
            </button>
            <button onClick={onConfirm}
              className="flex-1 min-h-12 rounded-xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition cursor-pointer">
              {antes ? 'Registrar igual' : 'Confirmar entrada'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function GuardiaPanel({ usuario, onLogout, isDark, toggleDark }: {
  usuario: string
  onLogout: () => void
  isDark: boolean
  toggleDark: () => void
}) {
  const [now,         setNow]         = useState(new Date())
  const [tab,         setTab]         = useState<Situacion>('ahora')
  const [franja,      setFranja]      = useState<Franja>('todo')
  const [filtroAbierto, setFiltroAbierto] = useState(false)
  const [search,      setSearch]      = useState('')
  const [customDesde, setCustomDesde] = useState('08:00')
  const [customHasta, setCustomHasta] = useState('18:00')
  const [confirmId,   setConfirmId]   = useState<string | null>(null)
  const [online,      setOnline]      = useState(true)

  // Entradas registradas hoy: se guardan en este dispositivo (se reinician cada día).
  const storageKey = `accesos_entradas_${usuario}_${fechaKey(new Date())}`
  const [entradas, setEntradas] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      return new Set<string>(raw ? JSON.parse(raw) : [])
    } catch { return new Set<string>() }
  })

  const data = USUARIOS[usuario]

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])

  function guardarEntradas(next: Set<string>) {
    setEntradas(next)
    try { localStorage.setItem(storageKey, JSON.stringify([...next])) } catch { /* sin almacenamiento */ }
  }
  const marcarEntrada = (id: string) => { guardarEntradas(new Set(entradas).add(id)); setConfirmId(null) }
  const deshacerEntrada = (id: string) => { const n = new Set(entradas); n.delete(id); guardarEntradas(n) }

  const n = nowMin(now)
  const todas = data.autorizaciones ?? []
  const q = normalize(search)

  // Se aplican búsqueda y horario; luego se cuenta cada situación para los contadores de las pestañas.
  const filtradas = todas
    .filter(a => !q || normalize(a.nombre_visitante).includes(q) || normalize(a.unidad).includes(q))
    .filter(a => enFranja(a, franja, { desde: customDesde, hasta: customHasta }))
    .map(a => ({ a, sit: situacionDe(a, n, entradas.has(a.id)) }))

  const conteo: Record<Situacion, number> = { ahora: 0, proxima: 0, entro: 0, vencida: 0 }
  filtradas.forEach(x => { conteo[x.sit]++ })

  const lista = filtradas
    .filter(x => x.sit === tab)
    .sort((x, y) => {
      if (tab === 'ahora')   return minutosRestantes(x.a, n, 'ahora') - minutosRestantes(y.a, n, 'ahora')
      if (tab === 'vencida') return toMin(y.a.hora_hasta) - toMin(x.a.hora_hasta)
      return toMin(x.a.hora_desde) - toMin(y.a.hora_desde)
    })

  const aConfirmar = confirmId ? todas.find(a => a.id === confirmId) : undefined
  const confirmando = aConfirmar ? { a: aConfirmar, sit: situacionDe(aConfirmar, n, false) } : null
  const franjaActual = FRANJAS.find(f => f.key === franja)!
  const franjaTexto = franja === 'personalizado' ? `${customDesde}–${customHasta}` : franjaActual.label

  const vacioMensaje: Record<Situacion, string> = {
    ahora:   'No hay autorizaciones vigentes en este momento.',
    proxima: 'No quedan autorizaciones por empezar hoy.',
    entro:   'Todavía no registraste ninguna entrada hoy.',
    vencida: 'No hay autorizaciones vencidas.',
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      {confirmando && (
        <ConfirmEntradaModal
          a={confirmando.a} sit={confirmando.sit}
          onCancel={() => setConfirmId(null)}
          onConfirm={() => marcarEntrada(confirmando.a.id)}
        />
      )}

      <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-5 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">{formatFecha(now)}</p>
            <h1 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{data.barrio}</h1>
          </div>
          <div className="flex items-center gap-1">
            <div className="text-right mr-2">
              <p className="text-2xl font-mono font-bold text-gray-900 dark:text-white tabular-nums leading-none">{formatHora(now)}</p>
              <span className={`inline-flex items-center gap-1.5 text-xs mt-1 ${online ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${online ? 'bg-emerald-600 animate-pulse' : 'bg-red-600'}`} aria-hidden="true" />
                {online ? 'En línea' : 'Sin conexión'}
              </span>
            </div>
            <DarkToggle isDark={isDark} toggle={toggleDark} />
            <LogoutButton onLogout={onLogout} />
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-4 space-y-3">

        <div role="search">
          <label htmlFor="buscar" className="sr-only">Buscar por nombre o unidad</label>
          <div className="relative">
            <Icon name="search" strokeWidth={2.5} className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-gray-400 pointer-events-none" />
            <input
              id="buscar" type="search" placeholder="Buscar por nombre o unidad"
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 text-base sm:text-sm transition"
            />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Estado de las autorizaciones">
          {TABS.map(({ key, label }) => (
            <button key={key} onClick={() => setTab(key)} aria-pressed={tab === key}
              className={`flex flex-col items-center justify-center min-h-14 rounded-xl text-sm font-semibold transition cursor-pointer ${
                tab === key
                  ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                  : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}>
              <span>{label}</span>
              <span className={`text-sm font-mono tabular-nums ${tab === key ? 'opacity-90' : 'text-gray-600 dark:text-gray-400'}`}>{conteo[key]}</span>
            </button>
          ))}
        </div>

        <div>
          <button onClick={() => setFiltroAbierto(v => !v)} aria-expanded={filtroAbierto} aria-controls="filtro-horario"
            className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white py-1.5 cursor-pointer">
            <span>Horario: <span className="font-semibold">{franjaTexto}</span></span>
            <Icon name="chevron" className={`w-4 h-4 transition-transform ${filtroAbierto ? 'rotate-180' : ''}`} />
          </button>
          {filtroAbierto && (
            <div id="filtro-horario" className="mt-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3 space-y-3">
              <div className="flex flex-wrap gap-2">
                {FRANJAS.map(({ key, label, sub }) => (
                  <button key={key} onClick={() => setFranja(key)} aria-pressed={franja === key}
                    className={`px-3.5 min-h-11 rounded-xl text-sm font-medium transition cursor-pointer ${
                      franja === key
                        ? 'bg-accent-600 text-white'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}>
                    {label}{sub && <span className="ml-1.5 opacity-80 tabular-nums">{sub}</span>}
                  </button>
                ))}
              </div>
              {franja === 'personalizado' && (
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <label htmlFor="desde" className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Desde</label>
                    <input id="desde" type="time" value={customDesde} onChange={e => setCustomDesde(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-mono" />
                  </div>
                  <div className="flex-1">
                    <label htmlFor="hasta" className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Hasta</label>
                    <input id="hasta" type="time" value={customHasta} onChange={e => setCustomHasta(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-mono" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {lista.length === 0 ? (
          <div className="flex flex-col items-center text-center py-14 px-6">
            <Icon name="lock" className="w-9 h-9 mb-3 text-gray-400 dark:text-gray-500" strokeWidth={1.5} />
            <p className="text-base text-gray-800 dark:text-gray-200 font-medium">
              {search ? `Sin resultados para “${search}”.` : vacioMensaje[tab]}
            </p>
            {search ? (
              <button onClick={() => setSearch('')}
                className="mt-3 px-4 min-h-11 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-900 transition cursor-pointer">
                Borrar búsqueda
              </button>
            ) : tab === 'ahora' && conteo.proxima > 0 ? (
              <button onClick={() => setTab('proxima')}
                className="mt-3 px-4 min-h-11 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-900 transition cursor-pointer">
                Ver las {conteo.proxima} próximas
              </button>
            ) : franja !== 'todo' ? (
              <button onClick={() => setFranja('todo')}
                className="mt-3 px-4 min-h-11 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-900 transition cursor-pointer">
                Mostrar todo el día
              </button>
            ) : null}
          </div>
        ) : (
          <ul className="space-y-2">
            {lista.map(({ a, sit }) => {
              const tipo = TIPO_STYLE[a.tipo]
              const resto = sit === 'ahora' || sit === 'proxima' ? minutosRestantes(a, n, sit) : 0
              return (
                <li key={a.id}
                  className={`bg-white dark:bg-gray-900 rounded-xl border px-4 py-3.5 flex items-center gap-3 ${
                    sit === 'ahora'
                      ? 'border-emerald-300 dark:border-emerald-800'
                      : 'border-gray-200 dark:border-gray-800'
                  }`}>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className={`font-semibold text-lg leading-snug break-words ${sit === 'vencida' ? 'text-gray-600 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>
                        {a.nombre_visitante}
                      </p>
                      <span className={`flex-shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${tipo.classes}`}>{tipo.label}</span>
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-300 truncate">
                      {a.unidad}<span className="mx-1.5" aria-hidden="true">·</span>{a.vecino_nombre}
                    </p>
                    <p className="text-sm mt-1 tabular-nums">
                      {sit === 'ahora' && <span className="font-semibold text-emerald-800 dark:text-emerald-300">Vigente · quedan {formatDuracion(resto)}</span>}
                      {sit === 'proxima' && <span className="font-semibold text-amber-800 dark:text-amber-300">Empieza en {formatDuracion(resto)}</span>}
                      {sit === 'entro' && <span className="font-semibold text-accent-700 dark:text-accent-300">Ya ingresó</span>}
                      {sit === 'vencida' && <span className="font-semibold text-gray-700 dark:text-gray-300">Venció a las {a.hora_hasta}</span>}
                    </p>
                    <p className="text-sm text-gray-700 dark:text-gray-300 font-mono tabular-nums">{a.hora_desde} – {a.hora_hasta}</p>
                  </div>

                  {(sit === 'ahora' || sit === 'proxima') && (
                    <button
                      onClick={() => setConfirmId(a.id)}
                      aria-label={`Registrar entrada de ${a.nombre_visitante}`}
                      className={`flex-shrink-0 flex flex-col items-center justify-center gap-0.5 min-w-20 min-h-14 px-3 rounded-xl text-sm font-semibold transition cursor-pointer active:scale-95 ${
                        sit === 'ahora'
                          ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                          : 'bg-white dark:bg-gray-900 text-amber-900 dark:text-amber-200 border-2 border-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950'
                      }`}
                    >
                      <Icon name="check" className="w-5 h-5" strokeWidth={2.5} />
                      Entró
                    </button>
                  )}
                  {sit === 'entro' && (
                    <button
                      onClick={() => deshacerEntrada(a.id)}
                      aria-label={`Deshacer entrada de ${a.nombre_visitante}`}
                      className="flex-shrink-0 flex items-center gap-1.5 min-h-11 px-3 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
                    >
                      <Icon name="undo" />
                      Deshacer
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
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
    // Tema: lo guardado, o el del sistema si nunca eligió.
    const savedTheme = localStorage.getItem('theme')
    const dark = savedTheme ? savedTheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
    if (dark) {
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
