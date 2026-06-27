import { useEffect, useState } from 'react'
import {
  Menu, UserPlus, Pencil, Trash2, X, Eye, EyeOff,
  ShieldCheck, Briefcase, Wrench, Users,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import {
  obtenerUsuarios, crearUsuario, actualizarUsuario, eliminarUsuario,
} from '../../services/usuariosService'
import Sidebar from '../common/Sidebar'
import useSidebar from '../../hooks/useSidebar'

const ROLES = [
  { value: 'admin',     label: 'Administrador', icon: <ShieldCheck size={14} />, cls: 'bg-dm-yellow text-dm-black' },
  { value: 'encargado', label: 'Encargado',      icon: <Briefcase   size={14} />, cls: 'bg-blue-100 text-blue-700' },
  { value: 'tecnico',   label: 'Técnico',        icon: <Wrench      size={14} />, cls: 'bg-gray-100 text-gray-600' },
]

function BadgeRol({ rol }) {
  const cfg = ROLES.find(r => r.value === rol) ?? ROLES[2]
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${cfg.cls}`}>
      {cfg.icon} {cfg.label}
    </span>
  )
}

const FORM_VACIO = { nombre: '', email: '', password: '', rol: 'tecnico' }

export default function Usuarios() {
  const { user }              = useAuth()
  const { showToast }         = useToast()
  const { abierto, abrir, cerrar } = useSidebar()

  const [lista, setLista]           = useState([])
  const [cargando, setCargando]     = useState(true)
  const [modalAbierto, setModal]    = useState(false)
  const [editando, setEditando]     = useState(null)   // uid del usuario que se edita
  const [form, setForm]             = useState(FORM_VACIO)
  const [verPass, setVerPass]       = useState(false)
  const [guardando, setGuardando]   = useState(false)
  const [confirmarEliminar, setConfElim] = useState(null) // uid a eliminar

  useEffect(() => { cargar() }, [])

  async function cargar() {
    setCargando(true)
    try {
      setLista(await obtenerUsuarios())
    } catch {
      showToast('Error al cargar usuarios', 'error')
    } finally {
      setCargando(false)
    }
  }

  function abrirCrear() {
    setEditando(null)
    setForm(FORM_VACIO)
    setVerPass(false)
    setModal(true)
  }

  function abrirEditar(u) {
    setEditando(u.uid)
    setForm({ nombre: u.nombre, email: u.email, password: '', rol: u.rol })
    setVerPass(false)
    setModal(true)
  }

  function cerrarModal() {
    setModal(false)
    setEditando(null)
    setForm(FORM_VACIO)
  }

  async function handleGuardar(e) {
    e.preventDefault()
    if (!form.nombre.trim() || !form.email.trim()) {
      showToast('Nombre y correo son obligatorios', 'error')
      return
    }
    if (!editando && !form.password) {
      showToast('La contraseña es obligatoria al crear', 'error')
      return
    }
    setGuardando(true)
    try {
      if (editando) {
        const datos = { nombre: form.nombre.trim(), rol: form.rol }
        if (form.password) datos.password = form.password
        await actualizarUsuario(editando, datos)
        showToast('Usuario actualizado', 'success')
      } else {
        await crearUsuario({
          nombre:   form.nombre.trim(),
          email:    form.email.trim().toLowerCase(),
          password: form.password,
          rol:      form.rol,
        })
        showToast('Usuario creado', 'success')
      }
      cerrarModal()
      await cargar()
    } catch (err) {
      showToast(err.message ?? 'Error al guardar', 'error')
    } finally {
      setGuardando(false)
    }
  }

  async function handleToggleActivo(u) {
    try {
      await actualizarUsuario(u.uid, { activo: !u.activo })
      showToast(u.activo ? 'Usuario desactivado' : 'Usuario activado', 'info')
      await cargar()
    } catch {
      showToast('Error al cambiar estado', 'error')
    }
  }

  async function handleEliminar(uid) {
    if (uid === user.uid) {
      showToast('No podés eliminar tu propia cuenta', 'error')
      setConfElim(null)
      return
    }
    try {
      await eliminarUsuario(uid)
      showToast('Usuario eliminado', 'success')
      setConfElim(null)
      await cargar()
    } catch {
      showToast('Error al eliminar', 'error')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar abierto={abierto} onCerrar={cerrar} />

      {/* Header */}
      <header className="bg-dm-black text-white px-4 py-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button onClick={abrir} className="text-gray-300 hover:text-white cursor-pointer">
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <Users size={18} className="text-dm-yellow" />
            <span className="font-semibold">Usuarios</span>
          </div>
        </div>
        <button
          onClick={abrirCrear}
          className="flex items-center gap-1.5 bg-dm-yellow hover:bg-dm-yellow-dark text-dm-black
                     font-semibold text-sm px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
        >
          <UserPlus size={15} />
          <span className="hidden sm:inline">Nuevo usuario</span>
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        <p className="text-sm text-gray-500 mb-4">
          {lista.length} usuario{lista.length !== 1 ? 's' : ''} registrado{lista.length !== 1 ? 's' : ''}
        </p>

        {/* Lista */}
        <div className="card divide-y divide-gray-100">
          {cargando ? (
            <div className="py-10 text-center text-gray-400 text-sm">Cargando...</div>
          ) : lista.length === 0 ? (
            <div className="py-10 text-center text-gray-400 text-sm">
              <Users size={32} className="mx-auto mb-2 opacity-40" />
              No hay usuarios todavía.
            </div>
          ) : (
            lista.map(u => (
              <div key={u.uid} className={`flex items-center gap-3 py-3 px-1 ${!u.activo ? 'opacity-50' : ''}`}>
                {/* Avatar inicial */}
                <div className="w-9 h-9 rounded-full bg-dm-black flex items-center justify-center
                                text-dm-yellow font-bold text-sm flex-shrink-0">
                  {u.nombre?.charAt(0).toUpperCase()}
                </div>

                {/* Datos */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-sm text-dm-black">{u.nombre}</p>
                    {!u.activo && (
                      <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">inactivo</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 truncate">{u.email}</p>
                  <div className="mt-1">
                    <BadgeRol rol={u.rol} />
                  </div>
                </div>

                {/* Acciones */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  {/* Activar/desactivar */}
                  {u.uid !== user.uid && (
                    <button
                      onClick={() => handleToggleActivo(u)}
                      title={u.activo ? 'Desactivar' : 'Activar'}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer transition-colors"
                    >
                      {u.activo
                        ? <span className="text-xs font-medium">ON</span>
                        : <span className="text-xs font-medium text-red-400">OFF</span>
                      }
                    </button>
                  )}
                  {/* Editar */}
                  <button
                    onClick={() => abrirEditar(u)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-dm-yellow hover:bg-yellow-50 cursor-pointer transition-colors"
                  >
                    <Pencil size={15} />
                  </button>
                  {/* Eliminar */}
                  {u.uid !== user.uid && (
                    <button
                      onClick={() => setConfElim(u.uid)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 cursor-pointer transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Modal crear / editar */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-dm-black">
                {editando ? 'Editar usuario' : 'Nuevo usuario'}
              </h2>
              <button onClick={cerrarModal} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleGuardar} className="px-5 py-4 space-y-4">
              {/* Nombre */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
                  placeholder="Nombre completo"
                  className="input-base"
                  disabled={guardando}
                />
              </div>

              {/* Email — solo al crear */}
              {!editando && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Correo electrónico</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="correo@ejemplo.com"
                    className="input-base"
                    disabled={guardando}
                  />
                </div>
              )}

              {/* Contraseña */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contraseña {editando && <span className="text-gray-400 font-normal">(dejar vacío para no cambiar)</span>}
                </label>
                <div className="relative">
                  <input
                    type={verPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder={editando ? '••••••••' : 'Mínimo 6 caracteres'}
                    className="input-base pr-10"
                    disabled={guardando}
                  />
                  <button
                    type="button"
                    onClick={() => setVerPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer"
                    tabIndex={-1}
                  >
                    {verPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Rol */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                <select
                  value={form.rol}
                  onChange={e => setForm(f => ({ ...f, rol: e.target.value }))}
                  className="input-base bg-white"
                  disabled={guardando}
                >
                  {ROLES.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>

              {/* Botones */}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={cerrarModal}
                  className="flex-1 btn-secondary text-sm"
                  disabled={guardando}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-primary text-sm"
                  disabled={guardando}
                >
                  {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal confirmar eliminar */}
      {confirmarEliminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl w-full max-w-xs shadow-xl p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={20} className="text-red-500" />
            </div>
            <h3 className="font-semibold text-dm-black mb-1">¿Eliminar usuario?</h3>
            <p className="text-sm text-gray-500 mb-5">Esta acción no se puede deshacer.</p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfElim(null)}
                className="flex-1 btn-secondary text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleEliminar(confirmarEliminar)}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold text-sm
                           px-4 py-2 rounded-lg transition-colors cursor-pointer"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
