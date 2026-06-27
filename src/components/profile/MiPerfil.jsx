import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu, ChevronLeft, User, Lock, Save, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { actualizarUsuario, cambiarPassword } from '../../services/usuariosService'
import Sidebar from '../common/Sidebar'
import useSidebar from '../../hooks/useSidebar'

const BADGE_ROL = {
  admin:     { label: 'Admin',     cls: 'bg-dm-yellow text-dm-black' },
  encargado: { label: 'Encargado', cls: 'bg-blue-500 text-white' },
  tecnico:   { label: 'Técnico',   cls: 'bg-gray-500 text-white' },
}

export default function MiPerfil() {
  const { user, actualizarUsuario: actualizarContexto } = useAuth()
  const { showToast }          = useToast()
  const navigate               = useNavigate()
  const { abierto, abrir, cerrar } = useSidebar()

  // ── Editar nombre ─────────────────────────────────────────────────────────
  const [nombre, setNombre]         = useState(user?.nombre ?? '')
  const [guardandoNombre, setGN]    = useState(false)

  // ── Cambiar contraseña ────────────────────────────────────────────────────
  const [passActual, setPassActual]   = useState('')
  const [passNueva, setPassNueva]     = useState('')
  const [passConfirm, setPassConfirm] = useState('')
  const [verActual, setVerActual]     = useState(false)
  const [verNueva, setVerNueva]       = useState(false)
  const [guardandoPass, setGP]        = useState(false)

  const badge = BADGE_ROL[user?.rol] ?? BADGE_ROL.tecnico

  // ── Guardar nombre ────────────────────────────────────────────────────────
  async function handleGuardarNombre(e) {
    e.preventDefault()
    if (!nombre.trim()) { showToast('El nombre no puede estar vacío', 'error'); return }
    if (nombre.trim() === user?.nombre) { showToast('No hay cambios en el nombre', 'info'); return }
    setGN(true)
    try {
      await actualizarUsuario(user.uid, { nombre: nombre.trim() })
      actualizarContexto({ nombre: nombre.trim() })
      showToast('Nombre actualizado', 'success')
    } catch {
      showToast('Error al actualizar el nombre', 'error')
    } finally {
      setGN(false)
    }
  }

  // ── Cambiar contraseña ────────────────────────────────────────────────────
  async function handleCambiarPassword(e) {
    e.preventDefault()
    if (!passActual)              { showToast('Ingresa tu contraseña actual', 'error'); return }
    if (passNueva.length < 6)     { showToast('La nueva contraseña debe tener al menos 6 caracteres', 'error'); return }
    if (passNueva !== passConfirm) { showToast('Las contraseñas nuevas no coinciden', 'error'); return }
    setGP(true)
    try {
      await cambiarPassword(user.uid, passActual, passNueva)
      setPassActual('')
      setPassNueva('')
      setPassConfirm('')
      showToast('Contraseña actualizada correctamente', 'success')
    } catch (err) {
      showToast(err.message ?? 'Error al cambiar la contraseña', 'error')
    } finally {
      setGP(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar abierto={abierto} onCerrar={cerrar} />

      {/* Header */}
      <header className="bg-dm-black text-white px-4 py-4 flex items-center gap-3 sticky top-0 z-20">
        <button onClick={abrir} className="text-gray-300 hover:text-white cursor-pointer">
          <Menu size={22} />
        </button>
        <button onClick={() => navigate(-1)} className="text-gray-300 hover:text-white cursor-pointer">
          <ChevronLeft size={22} />
        </button>
        <span className="font-semibold">Mi perfil</span>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-5">

        {/* Avatar y datos actuales */}
        <div className="card flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-dm-black flex items-center justify-center flex-shrink-0">
            <span className="text-dm-yellow text-2xl font-bold">
              {user?.nombre?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-dm-black truncate">{user?.nombre}</p>
            <p className="text-sm text-gray-400 truncate">{user?.email}</p>
            <span className={`inline-block mt-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ${badge.cls}`}>
              {badge.label}
            </span>
          </div>
        </div>

        {/* Editar nombre */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <User size={16} className="text-dm-yellow" />
            <h2 className="font-semibold text-dm-black text-sm uppercase tracking-wide">Editar nombre</h2>
          </div>
          <form onSubmit={handleGuardarNombre} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo</label>
              <input
                type="text"
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                className="input-base"
                disabled={guardandoNombre}
                placeholder="Tu nombre"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Correo electrónico</label>
              <input
                type="email"
                value={user?.email ?? ''}
                className="input-base bg-gray-50 text-gray-400 cursor-not-allowed"
                disabled
                readOnly
              />
              <p className="text-xs text-gray-400 mt-1">El correo no se puede cambiar.</p>
            </div>
            <button
              type="submit"
              disabled={guardandoNombre}
              className="w-full btn-primary py-2.5 flex items-center justify-center gap-2"
            >
              <Save size={15} />
              {guardandoNombre ? 'Guardando...' : 'Guardar nombre'}
            </button>
          </form>
        </div>

        {/* Cambiar contraseña */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Lock size={16} className="text-dm-yellow" />
            <h2 className="font-semibold text-dm-black text-sm uppercase tracking-wide">Cambiar contraseña</h2>
          </div>
          <form onSubmit={handleCambiarPassword} className="space-y-3">

            {/* Contraseña actual */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña actual</label>
              <div className="relative">
                <input
                  type={verActual ? 'text' : 'password'}
                  value={passActual}
                  onChange={e => setPassActual(e.target.value)}
                  className="input-base pr-10"
                  placeholder="••••••••"
                  disabled={guardandoPass}
                />
                <button
                  type="button"
                  onClick={() => setVerActual(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {verActual ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Nueva contraseña */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nueva contraseña</label>
              <div className="relative">
                <input
                  type={verNueva ? 'text' : 'password'}
                  value={passNueva}
                  onChange={e => setPassNueva(e.target.value)}
                  className="input-base pr-10"
                  placeholder="Mínimo 6 caracteres"
                  disabled={guardandoPass}
                />
                <button
                  type="button"
                  onClick={() => setVerNueva(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {verNueva ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Confirmar nueva */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar nueva contraseña</label>
              <input
                type="password"
                value={passConfirm}
                onChange={e => setPassConfirm(e.target.value)}
                className="input-base"
                placeholder="Repite la nueva contraseña"
                disabled={guardandoPass}
              />
            </div>

            <button
              type="submit"
              disabled={guardandoPass}
              className="w-full btn-primary py-2.5 flex items-center justify-center gap-2"
            >
              <Lock size={15} />
              {guardandoPass ? 'Guardando...' : 'Cambiar contraseña'}
            </button>
          </form>
        </div>

      </main>
    </div>
  )
}
