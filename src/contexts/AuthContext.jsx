import { createContext, useContext, useEffect, useState } from 'react'
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db } from '../services/firebase'
import { validarPasswordDemo } from '../services/usuariosService'

// Roles disponibles: admin | encargado | tecnico
const AuthContext = createContext(null)

// Credencial de acceso inicial (el nombre lo define el admin desde Usuarios)
// Los demás usuarios los crea el administrador desde la pantalla de Usuarios

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)   // datos completos + rol
  const [loading, setLoading] = useState(true)   // esperando respuesta de Firebase

  // Escucha cambios de sesión
  useEffect(() => {
    // Si Firebase no está configurado, saltamos directamente al login
    if (!auth) {
      setLoading(false)
      return
    }

    // Timeout de seguridad: si Firebase no responde en 8s, desbloquea la app
    const timeout = setTimeout(() => setLoading(false), 8000)

    let unsubscribe = () => {}
    try {
      unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        clearTimeout(timeout)
        try {
          if (firebaseUser) {
            const snap = await getDoc(doc(db, 'usuarios', firebaseUser.uid))
            if (snap.exists()) {
              setUser({ uid: firebaseUser.uid, email: firebaseUser.email, ...snap.data() })
            } else {
              const perfil = {
                nombre: firebaseUser.displayName ?? firebaseUser.email.split('@')[0],
                email:  firebaseUser.email,
                rol:    'tecnico',
                activo: true,
              }
              await setDoc(doc(db, 'usuarios', firebaseUser.uid), perfil)
              setUser({ uid: firebaseUser.uid, ...perfil })
            }
          } else {
            setUser(null)
          }
        } catch {
          setUser(null)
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

  // Iniciar sesión con email y contraseña
  async function login(email, password) {
    // Modo demo: Firebase no configurado — valida contra localStorage
    if (!auth) {
      const demo = validarPasswordDemo(email, password)
      if (!demo) throw { code: 'auth/invalid-credential' }
      const { password: _, ...perfil } = demo
      setUser(perfil)
      return perfil
    }
    const cred = await signInWithEmailAndPassword(auth, email, password)
    return cred.user
  }

  // Cerrar sesión
  async function logout() {
    if (!auth) { setUser(null); return }
    await signOut(auth)
  }

  // Actualiza datos del usuario en contexto (sin recargar)
  function actualizarUsuario(datos) {
    setUser(prev => ({ ...prev, ...datos }))
  }

  // Helpers de rol
  const esAdmin      = user?.rol === 'admin'
  const esEncargado  = user?.rol === 'encargado'
  const esTecnico    = user?.rol === 'tecnico'
  const puedeVerPrecios = esAdmin || esEncargado

  const value = {
    user,
    loading,
    login,
    logout,
    actualizarUsuario,
    esAdmin,
    esEncargado,
    esTecnico,
    puedeVerPrecios,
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
