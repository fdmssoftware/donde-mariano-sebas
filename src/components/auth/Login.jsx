import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Wrench } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'

const MENSAJES_ERROR = {
  'auth/user-not-found':        'Usuario no encontrado.',
  'auth/wrong-password':        'Contraseña incorrecta.',
  'auth/invalid-email':         'El correo no es válido.',
  'auth/too-many-requests':     'Demasiados intentos. Intenta más tarde.',
  'auth/invalid-credential':    'Correo o contraseña incorrectos.',
  'auth/network-request-failed':'Sin conexión. Verifica tu red.',
}

export default function Login() {
  const [email, setEmail]         = useState('admin@dms.com')
  const [password, setPassword]   = useState('')
  const [verPassword, setVerPass] = useState(false)
  const [cargando, setCargando]   = useState(false)
  const [error, setError]         = useState('')

  const { login, user } = useAuth()
  const { showToast }   = useToast()
  const navigate        = useNavigate()

  // Navega al dashboard cuando el usuario quede disponible en el contexto
  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [user])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email || !password) {
      setError('Completa todos los campos.')
      return
    }
    setError('')
    setCargando(true)
    try {
      await login(email.trim(), password)
      showToast('Bienvenido al taller', 'success')
      // La navegación la maneja el useEffect cuando user se actualiza en el contexto
    } catch (err) {
      const msg = MENSAJES_ERROR[err.code] ?? 'Error al iniciar sesión. Intenta de nuevo.'
      setError(msg)
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-dm-black px-4">

      <div className="w-full max-w-sm">

        {/* Logo + nombre */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 rounded-2xl bg-dm-black-soft flex items-center justify-center mb-4 overflow-hidden border border-dm-black-light">
            <img
              src="/logo.png"
              alt="Logo Donde Mariano & Sebas"
              className="w-full h-full object-contain"
              onError={e => {
                e.currentTarget.style.display = 'none'
                e.currentTarget.nextSibling.style.display = 'flex'
              }}
            />
            <div className="hidden w-full h-full items-center justify-center" aria-hidden="true">
              <Wrench size={36} className="text-dm-yellow" />
            </div>
          </div>
          <h1 className="text-white text-2xl font-bold text-center leading-tight">
            Donde Mariano <span className="text-dm-yellow">&</span> Sebas
          </h1>
          <p className="text-gray-400 text-sm mt-1">Sistema de Gestión · Taller de Electrodomésticos</p>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="bg-dm-black-soft rounded-2xl p-6 border border-dm-black-light">
          <h2 className="text-white font-semibold text-lg mb-5">Iniciar sesión</h2>

          <div className="mb-4">
            <label className="block text-gray-300 text-sm font-medium mb-1.5">
              Correo electrónico
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="usuario@ejemplo.com"
              className="w-full bg-dm-black border border-dm-black-light rounded-lg px-3 py-2.5
                         text-white placeholder-gray-600 text-sm
                         focus:outline-none focus:ring-2 focus:ring-dm-yellow focus:border-transparent
                         transition-shadow duration-150"
              autoComplete="email"
              disabled={cargando}
            />
          </div>

          <div className="mb-5">
            <label className="block text-gray-300 text-sm font-medium mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <input
                type={verPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-dm-black border border-dm-black-light rounded-lg px-3 py-2.5 pr-10
                           text-white placeholder-gray-600 text-sm
                           focus:outline-none focus:ring-2 focus:ring-dm-yellow focus:border-transparent
                           transition-shadow duration-150"
                autoComplete="current-password"
                disabled={cargando}
              />
              <button
                type="button"
                onClick={() => setVerPass(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 cursor-pointer"
                tabIndex={-1}
              >
                {verPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 text-sm text-red-400 bg-red-900/20 border border-red-800/40 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-dm-yellow hover:bg-dm-yellow-dark text-dm-black font-bold py-2.5 rounded-lg
                       transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed
                       text-sm cursor-pointer"
          >
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <p className="text-center text-gray-600 text-xs mt-6">
          ¿Sin acceso? Contacta al administrador.
        </p>
      </div>
    </div>
  )
}
