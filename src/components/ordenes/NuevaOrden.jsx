import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu, ChevronLeft } from 'lucide-react'
import { crearOrden } from '../../services/ordenesService'
import { obtenerUsuarios } from '../../services/usuariosService'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import Sidebar from '../common/Sidebar'
import useSidebar from '../../hooks/useSidebar'
import ComprobanteOrden from './ComprobanteOrden'

export default function NuevaOrden() {
  const { user }               = useAuth()
  const { showToast }          = useToast()
  const navigate               = useNavigate()
  const { abierto, abrir, cerrar } = useSidebar()
  const [ordenCreada, setOrdenCreada] = useState(null)

  const [tecnicos, setTecnicos] = useState([])
  const [guardando, setGuardando] = useState(false)

  // Fecha de hoy en formato yyyy-mm-dd para el input type="date"
  const hoy = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState({
    clienteNombre:   '',
    clienteTelefono: '',
    equipo:          '',
    problema:        '',
    observaciones:   '',
    garantia:        false,
    tecnicoId:       '',
    tecnicoNombre:   '',
    fechaIngreso:    hoy,
  })

  useEffect(() => {
    obtenerUsuarios()
      .then(lista => setTecnicos(lista.filter(u => u.activo && u.rol === 'tecnico')))
      .catch(() => {})
  }, [])

  function set(campo, valor) {
    setForm(f => ({ ...f, [campo]: valor }))
  }

  function seleccionarTecnico(uid) {
    const t = tecnicos.find(u => u.uid === uid)
    setForm(f => ({ ...f, tecnicoId: uid, tecnicoNombre: t?.nombre ?? '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.clienteNombre.trim()) { showToast('El nombre del cliente es obligatorio', 'error'); return }
    if (!form.equipo.trim())        { showToast('El equipo/artículo es obligatorio', 'error');   return }
    if (!form.problema.trim())      { showToast('El problema es obligatorio', 'error');           return }

    setGuardando(true)
    try {
      const orden = await crearOrden({
        cliente:         { nombre: form.clienteNombre.trim(), telefono: form.clienteTelefono.trim() },
        equipo:          form.equipo.trim(),
        problema:        form.problema.trim(),
        observaciones:   form.observaciones.trim(),
        garantia:        form.garantia,
        tecnicoId:       form.tecnicoId,
        tecnicoNombre:   form.tecnicoNombre,
        fechaIngreso:    new Date(form.fechaIngreso + 'T12:00:00').toISOString(),
        creadoPor:       user.uid,
        creadoPorNombre: user.nombre,
      })
      showToast(`Orden ${orden.numeroOrden} creada`, 'success')
      setOrdenCreada(orden)
    } catch (err) {
      showToast(err.message ?? 'Error al crear la orden', 'error')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
    <div className="min-h-screen bg-gray-50">
      <Sidebar abierto={abierto} onCerrar={cerrar} />

      {/* Header */}
      <header className="bg-dm-black text-white px-4 py-4 flex items-center gap-3 sticky top-0 z-20">
        <button onClick={abrir} className="text-gray-300 hover:text-white cursor-pointer">
          <Menu size={22} />
        </button>
        <button
          onClick={() => navigate('/ordenes')}
          className="text-gray-300 hover:text-white cursor-pointer"
        >
          <ChevronLeft size={22} />
        </button>
        <span className="font-semibold">Nueva orden de trabajo</span>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6">
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Sección cliente */}
          <div className="card">
            <h2 className="font-semibold text-dm-black mb-4 text-sm uppercase tracking-wide">
              Datos del cliente
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre del cliente <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.clienteNombre}
                  onChange={e => set('clienteNombre', e.target.value)}
                  placeholder="Ej: Juan Rodríguez"
                  className="input-base"
                  disabled={guardando}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teléfono
                </label>
                <input
                  type="tel"
                  value={form.clienteTelefono}
                  onChange={e => set('clienteTelefono', e.target.value)}
                  placeholder="Ej: 300 123 4567"
                  className="input-base"
                  disabled={guardando}
                />
              </div>
            </div>
          </div>

          {/* Sección equipo */}
          <div className="card">
            <h2 className="font-semibold text-dm-black mb-4 text-sm uppercase tracking-wide">
              Equipo / Artículo
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descripción del equipo <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.equipo}
                  onChange={e => set('equipo', e.target.value)}
                  placeholder="Ej: Taladro Bosch 500W negro"
                  className="input-base"
                  disabled={guardando}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Problema que reporta el cliente <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={form.problema}
                  onChange={e => set('problema', e.target.value)}
                  placeholder="Ej: No enciende, hace un ruido raro al girar..."
                  rows={3}
                  className="input-base resize-none"
                  disabled={guardando}
                />
              </div>
            </div>
          </div>

          {/* Observaciones y Garantía */}
          <div className="card">
            <h2 className="font-semibold text-dm-black mb-4 text-sm uppercase tracking-wide">
              Observaciones y Garantía
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Observaciones</label>
                <textarea
                  value={form.observaciones}
                  onChange={e => set('observaciones', e.target.value)}
                  placeholder="Ej: Sufrió un golpe, tiene rayones..."
                  rows={3}
                  className="input-base resize-none"
                  disabled={guardando}
                />
              </div>
              <div className="flex items-center gap-3">
                <label className="text-sm font-medium text-gray-700">Garantía:</label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="garantia"
                    checked={form.garantia === true}
                    onChange={() => set('garantia', true)}
                    disabled={guardando}
                    className="accent-dm-yellow"
                  />
                  <span className="text-sm">Sí</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="garantia"
                    checked={form.garantia === false}
                    onChange={() => set('garantia', false)}
                    disabled={guardando}
                    className="accent-dm-yellow"
                  />
                  <span className="text-sm">No</span>
                </label>
              </div>
            </div>
          </div>

          {/* Fecha de ingreso */}
          <div className="card">
            <h2 className="font-semibold text-dm-black mb-4 text-sm uppercase tracking-wide">
              Fecha de ingreso
            </h2>
            <input
              type="date"
              value={form.fechaIngreso}
              onChange={e => set('fechaIngreso', e.target.value)}
              className="input-base"
              disabled={guardando}
            />
          </div>

          {/* Técnico */}
          <div className="card">
            <h2 className="font-semibold text-dm-black mb-4 text-sm uppercase tracking-wide">
              Asignar técnico
            </h2>
            <select
              value={form.tecnicoId}
              onChange={e => seleccionarTecnico(e.target.value)}
              className="input-base bg-white"
              disabled={guardando}
            >
              <option value="">— Sin asignar —</option>
              {tecnicos.map(t => (
                <option key={t.uid} value={t.uid}>{t.nombre} ({t.rol})</option>
              ))}
            </select>
          </div>

          {/* Botón */}
          <button
            type="submit"
            disabled={guardando}
            className="w-full btn-primary py-3 text-base"
          >
            {guardando ? 'Guardando...' : 'Crear orden'}
          </button>

        </form>
      </main>
    </div>

    {/* Modal comprobante al crear */}
    {ordenCreada && (
      <ComprobanteOrden
        orden={ordenCreada}
        onCerrar={() => {
          setOrdenCreada(null)
          setForm({ clienteNombre: '', clienteTelefono: '', equipo: '', problema: '', observaciones: '', garantia: false, tecnicoId: '', tecnicoNombre: '', fechaIngreso: new Date().toISOString().split('T')[0] })
        }}
      />
    )}
    </>
  )
}
