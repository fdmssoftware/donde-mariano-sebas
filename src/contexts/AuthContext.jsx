import { createContext, useContext, useEffect, useState } from 'react'
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db } from '../services/firebase'
import { validarPasswordDemo } from '../services/usuariosService'

const AuthContext = createContext(null)

// Promise con timeout para evitar que Firebase se cuelgue indefinidamente
function withTimeout(promise, ms = 8000) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject({ code: 'auth/network-request-failed' }), ms)
    ),
  ])
}

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!auth) {
      setLoading(false)
      return
    }

    const timeout = setTimeout(() => setLoading(false), 8000)

    let unsubscribe = () => {}
    try {
      unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        clearTimeout(timeout)
        try {
          if (firebaseUser) {
            const snap = await withTimeout(getDoc(doc(db, 'usuarios', firebaseUser.uid)), 5000)
            if (snap.exists()) {
              setUser({ uid: firebaseUser.uid, email: firebaseUser.email, ...snap.data() })
            } else {
              const perfil = {
                nombre: firebaseUser.displayName ?? firebaseUser.email.split('@')[0],
                email:  firebaseUser.email,
                rol:    'admin',
                activo: true,
              }
              try {
                await withTimeout(setDoc(doc(db, 'usuarios', firebaseUser.uid), perfil), 5000)
              } catch {
                // Ignora error de escritura, igual establecemos el usuario
              }
              setUser({ uid: firebaseUser.uid, ...perfil })
            }
          } else {
            setUser(null)
          }
        } catch {
          // Firestore falló pero si hay usuario Firebase, creamos sesión básica
          if (firebaseUser) {
            setUser({
              uid:    firebaseUser.uid,
              email:  firebaseUser.email,
              nombre: firebaseUser.email.split('@')[0],
              rol:    'admin',
              activo: true,
            })
          } else {
            setUser(null)
          }
        } finally {
          setLoading(false)
        }
      })
    } catch {
      clearTimeout(timeout)
      setLoading(false)
    }

    return () => { clearTimeout(timeout); unsubscribe() }
  }, [])

  async function login(email, password) {
    // Sin Firebase configurado → modo demo directo
    if (!auth) {
      const demo = validarPasswordDemo(email, password)
      if (!demo) throw { code: 'auth/invalid-credential' }
      const { password: _, ...perfil } = demo
      setUser(perfil)
      return perfil
    }

    // Con Firebase: intenta autenticar con timeout de 8 segundos
    try {
      const cred = await withTimeout(
        signInWithEmailAndPassword(auth, email, password),
        8000
      )
      return cred.user
    } catch (firebaseErr) {
      // Si Firebase falla por red o el usuario no existe en Firebase,
      // intenta con el modo demo como respaldo
      if (
        firebaseErr.code === 'auth/network-request-failed' ||
        firebaseErr.code === 'auth/user-not-found' ||
        firebaseErr.code === 'auth/invalid-credential'
      ) {
        const demo = validarPasswordDemo(email, password)
        if (demo) {
          const { password: _, ...perfil } = demo
          setUser(perfil)
          return perfil
        }
      }
      throw firebaseErr
    }
  }

  async function logout() {
    if (!auth) { setUser(null); return }
    await signOut(auth)
    setUser(null)
  }

  function actualizarUsuario(datos) {
    setUser(prev => ({ ...prev, ...datos }))
  }

  const esAdmin      = user?.rol === 'admin'
  const esEncargado  = user?.rol === 'encargado'
  const esTecnico    = user?.rol === 'tecnico'
  const puedeVerPrecios = esAdmin || esEncargado

  const value = {
    user, loading, login, logout, actualizarUsuario,
    esAdmin, esEncargado, esTecnico, puedeVerPrecios,
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dm-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-dm-yellow border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 text-sm">Cargando...</p>
        </div>
      </div>
    )
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
