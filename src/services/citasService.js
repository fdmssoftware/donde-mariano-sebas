/**
 * Servicio de citas / Servicios a Domicilio.
 * Modo demo: localStorage. Modo Firebase: Firestore.
 */
import { db } from './firebase'
import {
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy,
} from 'firebase/firestore'

const STORAGE_KEY  = 'dms_citas'
const CONTADOR_KEY = 'dms_cita_contador'

// ── Helpers localStorage ───────────────────────────────────────────────────────

function leer() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [] } catch { return [] }
}
function guardar(lista) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lista))
}
function siguienteNumero() {
  const n = parseInt(localStorage.getItem(CONTADOR_KEY) ?? '0') + 1
  localStorage.setItem(CONTADOR_KEY, String(n))
  return 'CIT-' + String(n).padStart(4, '0')
}

// ── Helpers de fecha ───────────────────────────────────────────────────────────

export function toDate(val) {
  if (!val) return null
  if (val instanceof Date) return val
  if (typeof val === 'string') return new Date(val)
  if (val?.toDate) return val.toDate()
  if (val?.seconds) return new Date(val.seconds * 1000)
  return null
}

export function formatFecha(val) {
  const d = toDate(val)
  if (!d) return '—'
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatFechaHora(val) {
  const d = toDate(val)
  if (!d) return '—'
  return d.toLocaleDateString('es-CO', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

// ── Constantes ─────────────────────────────────────────────────────────────────

export const ESTADOS_CITA = {
  pendiente:  { label: 'Pendiente',  bg: 'bg-yellow-100', text: 'text-yellow-800' },
  confirmada: { label: 'Confirmada', bg: 'bg-blue-100',   text: 'text-blue-800'   },
  en_camino:  { label: 'En camino',  bg: 'bg-orange-100', text: 'text-orange-800' },
  completada: { label: 'Completada', bg: 'bg-green-100',  text: 'text-green-800'  },
  cancelada:  { label: 'Cancelada',  bg: 'bg-gray-100',   text: 'text-gray-500'   },
}

export const FLUJO_ESTADOS = ['pendiente', 'confirmada', 'en_camino', 'completada']

export const TIPOS_SERVICIO = [
  'Mantenimiento',
  'Reparación',
  'Instalación',
  'Revisión',
  'Otro',
]

// ── Google Calendar ────────────────────────────────────────────────────────────

export function googleCalendarUrl(cita) {
  const inicio = toDate(cita.fechaVisita)
  if (!inicio) return '#'
  const fin = new Date(inicio.getTime() + 2 * 60 * 60 * 1000) // 2 horas
  const fmt = d => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'

  const params = new URLSearchParams({
    action:   'TEMPLATE',
    text:     `Servicio domicilio — ${cita.cliente?.nombre ?? ''}`,
    dates:    `${fmt(inicio)}/${fmt(fin)}`,
    details:  [
      `Cita: ${cita.numeroCita}`,
      `Tipo: ${cita.tipoServicio}`,
      `Equipo: ${cita.equipo}`,
      cita.tecnicoNombre ? `Técnico: ${cita.tecnicoNombre}` : null,
      cita.notas ? `Notas: ${cita.notas}` : null,
    ].filter(Boolean).join('\n'),
    location: cita.cliente?.direccion ?? '',
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

// ── WhatsApp ───────────────────────────────────────────────────────────────────

export function whatsAppCita(cita) {
  const tel = cita.cliente?.telefono?.replace(/\D/g, '')
  if (!tel) return null
  const numero = tel.startsWith('57') ? tel : `57${tel}`

  const msg = [
    `🛠️ *DONDE MARIANO & SEBAS*`,
    `*Confirmación de visita a domicilio*`,
    ``,
    `📋 *N° de cita:* ${cita.numeroCita}`,
    `📅 *Fecha y hora:* ${formatFechaHora(cita.fechaVisita)}`,
    ``,
    `👤 *Cliente:* ${cita.cliente?.nombre}`,
    `📍 *Dirección:* ${cita.cliente?.direccion || 'No registrada'}`,
    `🔧 *Servicio:* ${cita.tipoServicio} — ${cita.equipo}`,
    cita.tecnicoNombre ? `👨‍🔧 *Técnico:* ${cita.tecnicoNombre}` : null,
    ``,
    `_Estaremos en su domicilio en la fecha indicada. ¡Gracias!_ 🙏`,
  ].filter(Boolean).join('\n')

  return `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`
}

// ── API pública ────────────────────────────────────────────────────────────────

export async function obtenerCitas() {
  if (!db) {
    return leer().sort((a, b) => new Date(b.fechaVisita) - new Date(a.fechaVisita))
  }
  const snap = await getDocs(query(collection(db, 'citas'), orderBy('fechaVisita', 'desc')))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function obtenerCita(id) {
  if (!db) {
    return leer().find(c => c.id === id) ?? null
  }
  const snap = await getDoc(doc(db, 'citas', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function crearCita({
  cliente, tipoServicio, equipo, notas, fechaVisita,
  tecnicoId, tecnicoNombre, creadoPor, creadoPorNombre,
}) {
  const ahora  = new Date().toISOString()
  const numero = siguienteNumero()

  const nueva = {
    numeroCita:      numero,
    cliente,
    tipoServicio,
    equipo,
    notas:           notas ?? '',
    fechaVisita,
    tecnicoId:       tecnicoId ?? '',
    tecnicoNombre:   tecnicoNombre ?? '',
    estado:          'pendiente',
    creadoPor,
    creadoPorNombre,
    creadoEn:        ahora,
    historial: [{ estado: 'pendiente', fecha: ahora, usuario: creadoPorNombre }],
  }

  if (!db) {
    const conId = { id: 'cit-' + Date.now(), ...nueva }
    guardar([conId, ...leer()])
    return conId
  }

  const ref = await addDoc(collection(db, 'citas'), nueva)
  return { id: ref.id, ...nueva }
}

export async function actualizarCita(id, datos) {
  const conFecha = { ...datos, ultimaActualizacion: new Date().toISOString() }
  if (!db) {
    guardar(leer().map(c => c.id === id ? { ...c, ...conFecha } : c))
    return
  }
  await updateDoc(doc(db, 'citas', id), conFecha)
}

export async function cambiarEstadoCita(id, nuevoEstado, usuarioNombre, citaActual) {
  const ahora   = new Date().toISOString()
  const entrada = { estado: nuevoEstado, fecha: ahora, usuario: usuarioNombre }
  const historial = [...(citaActual.historial ?? []), entrada]
  const datos = { estado: nuevoEstado, historial }
  await actualizarCita(id, datos)
  return datos
}

export async function eliminarCita(id) {
  if (!db) {
    guardar(leer().filter(c => c.id !== id))
    return
  }
  await deleteDoc(doc(db, 'citas', id))
}
