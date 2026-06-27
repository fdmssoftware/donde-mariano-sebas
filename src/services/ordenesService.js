/**
 * Servicio de órdenes de trabajo.
 * Modo demo: localStorage. Modo Firebase: Firestore.
 */
import { db } from './firebase'
import {
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy, serverTimestamp, Timestamp,
} from 'firebase/firestore'

const STORAGE_KEY = 'dms_ordenes'
const CONTADOR_KEY = 'dms_orden_contador'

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
  return 'ORD-' + String(n).padStart(4, '0')
}

// Convierte fecha ISO string a objeto Date para la UI
export function toDate(val) {
  if (!val) return null
  if (val instanceof Date) return val
  if (typeof val === 'string') return new Date(val)
  if (val?.toDate) return val.toDate()           // Firestore Timestamp
  if (val?.seconds) return new Date(val.seconds * 1000)
  return null
}

export function formatFecha(val) {
  const d = toDate(val)
  if (!d) return '—'
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// ── API pública ────────────────────────────────────────────────────────────────

export async function obtenerOrdenes() {
  if (!db) {
    return leer().sort((a, b) => new Date(b.fechaIngreso) - new Date(a.fechaIngreso))
  }
  const snap = await getDocs(query(collection(db, 'ordenes'), orderBy('fechaIngreso', 'desc')))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function obtenerOrden(id) {
  if (!db) {
    return leer().find(o => o.id === id) ?? null
  }
  const snap = await getDoc(doc(db, 'ordenes', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function crearOrden({ cliente, equipo, problema, observaciones, garantia, tecnicoId, tecnicoNombre, creadoPor, creadoPorNombre, fechaIngreso }) {
  const ahora = fechaIngreso ?? new Date().toISOString()
  const numero = siguienteNumero()

  const nueva = {
    numeroOrden:    numero,
    cliente,                   // { nombre, telefono }
    equipo,
    problema,
    diagnostico:    '',
    observaciones:  observaciones ?? '',
    garantia:       garantia ?? false,
    estado:         'recibido',
    tecnicoId,
    tecnicoNombre,
    precio:         null,      // lo carga el técnico al revisar
    observaciones:  '',
    fechaIngreso:          ahora,
    fechaEntregaEstimada:  null,
    fechaArreglo:          null,
    creadoPor,
    creadoPorNombre,
    historial: [
      { estado: 'recibido', fecha: ahora, usuario: creadoPorNombre }
    ],
  }

  if (!db) {
    const conId = { id: 'ord-' + Date.now(), ...nueva }
    guardar([conId, ...leer()])
    return conId
  }

  const ref = await addDoc(collection(db, 'ordenes'), {
    ...nueva,
    fechaIngreso: serverTimestamp(),
  })
  return { id: ref.id, ...nueva }
}

export async function eliminarOrden(id) {
  if (!db) {
    guardar(leer().filter(o => o.id !== id))
    return
  }
  await deleteDoc(doc(db, 'ordenes', id))
}

export async function actualizarOrden(id, datos) {
  // Siempre registra cuándo fue la última actualización
  const conFecha = { ...datos, ultimaActualizacion: new Date().toISOString() }
  if (!db) {
    guardar(leer().map(o => o.id === id ? { ...o, ...conFecha } : o))
    return
  }
  await updateDoc(doc(db, 'ordenes', id), conFecha)
}

/**
 * Cambia el estado de una orden y registra en historial.
 * Si el nuevo estado es "listo", guarda fechaArreglo automáticamente.
 */
export async function cambiarEstado(id, nuevoEstado, usuarioNombre, ordenActual) {
  const ahora = new Date().toISOString()
  const entrada = { estado: nuevoEstado, fecha: ahora, usuario: usuarioNombre }
  const historial = [...(ordenActual.historial ?? []), entrada]

  const datos = {
    estado: nuevoEstado,
    historial,
    ...(nuevoEstado === 'listo' || nuevoEstado === 'entregado'
      ? { fechaArreglo: ahora }
      : {}),
  }

  await actualizarOrden(id, datos)
  return datos
}
