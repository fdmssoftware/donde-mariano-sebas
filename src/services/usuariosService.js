/**
 * Servicio de usuarios.
 * En modo demo usa localStorage.
 * Cuando Firebase esté activo, las funciones se conectan a Firestore.
 */
import { db } from './firebase'
import {
  collection, doc, getDocs, setDoc, updateDoc, deleteDoc, serverTimestamp,
} from 'firebase/firestore'

const STORAGE_KEY = 'dms_usuarios'

// ── Helpers localStorage (modo demo) ──────────────────────────────────────────

function leerDemo() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []
  } catch {
    return []
  }
}

function guardarDemo(lista) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lista))
}

function inicializarDemo() {
  if (leerDemo().length === 0) {
    guardarDemo([
      { uid: 'demo-1', nombre: 'Administrador',    email: 'admin@dms.com',     password: 'Admin2026*',     rol: 'admin',     activo: true },
      { uid: 'demo-2', nombre: 'Carlos Encargado', email: 'encargado@dms.com', password: 'Encargado2026*', rol: 'encargado', activo: true },
      { uid: 'demo-3', nombre: 'Pedro Técnico',    email: 'tecnico@dms.com',   password: 'Tecnico2026*',   rol: 'tecnico',   activo: true },
    ])
  }
}

// ── API pública ───────────────────────────────────────────────────────────────

export async function obtenerUsuarios() {
  if (!db) {
    inicializarDemo()
    return leerDemo().map(({ password, ...u }) => u) // nunca exponer password
  }
  const snap = await getDocs(collection(db, 'usuarios'))
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }))
}

export async function crearUsuario({ nombre, email, password, rol }) {
  if (!db) {
    inicializarDemo()
    const lista = leerDemo()
    if (lista.find(u => u.email === email)) {
      throw new Error('Ya existe un usuario con ese correo.')
    }
    const nuevo = {
      uid:    'demo-' + Date.now(),
      nombre, email, password, rol, activo: true,
    }
    guardarDemo([...lista, nuevo])
    const { password: _, ...sin } = nuevo
    return sin
  }
  // Con Firebase: crear en Auth + Firestore (requiere Admin SDK en backend)
  // Por ahora solo Firestore (el uid lo genera la UI)
  const uid = 'user-' + Date.now()
  const perfil = { nombre, email, rol, activo: true, creadoEn: serverTimestamp() }
  await setDoc(doc(db, 'usuarios', uid), perfil)
  return { uid, ...perfil }
}

export async function actualizarUsuario(uid, datos) {
  if (!db) {
    const lista = leerDemo().map(u =>
      u.uid === uid ? { ...u, ...datos } : u
    )
    guardarDemo(lista)
    return
  }
  await updateDoc(doc(db, 'usuarios', uid), datos)
}

export async function eliminarUsuario(uid) {
  if (!db) {
    guardarDemo(leerDemo().filter(u => u.uid !== uid))
    return
  }
  await deleteDoc(doc(db, 'usuarios', uid))
}

// Credenciales fijas de respaldo (para cuando Firebase no está disponible)
const CREDENCIALES_RESPALDO = [
  { uid: 'demo-1', nombre: 'Administrador',    email: 'admin@dms.com',     password: 'Admin2026*',     rol: 'admin',     activo: true },
  { uid: 'demo-2', nombre: 'Carlos Encargado', email: 'encargado@dms.com', password: 'Encargado2026*', rol: 'encargado', activo: true },
  { uid: 'demo-3', nombre: 'Pedro Técnico',    email: 'tecnico@dms.com',   password: 'Tecnico2026*',   rol: 'tecnico',   activo: true },
]

export function validarPasswordDemo(email, password) {
  inicializarDemo()
  // Primero busca en localStorage, luego en las credenciales de respaldo
  const enStorage = leerDemo().find(u => u.email === email && u.password === password)
  if (enStorage) return enStorage
  return CREDENCIALES_RESPALDO.find(u => u.email === email && u.password === password) ?? null
}

export async function cambiarPassword(uid, passwordActual, passwordNueva) {
  if (!db) {
    inicializarDemo()
    const lista = leerDemo()
    const usuario = lista.find(u => u.uid === uid)
    if (!usuario) throw new Error('Usuario no encontrado.')
    if (usuario.password !== passwordActual) throw new Error('La contraseña actual es incorrecta.')
    guardarDemo(lista.map(u => u.uid === uid ? { ...u, password: passwordNueva } : u))
    return
  }
  // Con Firebase: usar updatePassword del SDK de Auth
  throw new Error('Cambio de contraseña con Firebase aún no implementado.')
}
