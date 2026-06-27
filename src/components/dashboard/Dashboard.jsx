import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Menu, PlusCircle, ClipboardList, TrendingUp, Store,
  AlertTriangle, DollarSign, Bell, Clock, CalendarDays,
  ChevronRight, Wrench,
} from 'lucide-react'
import { obtenerOrdenes, formatFecha } from '../../services/ordenesService'
import { obtenerCitas } from '../../services/citasService'
import { ESTADOS } from '../../constants/estados.jsx'
import { useAuth } from '../../contexts/AuthContext'
import useAlertas from '../../hooks/useAlertas'
import Sidebar from '../common/Sidebar'
import useSidebar from '../../hooks/useSidebar'

function diasDesde(fechaISO) {
  if (!fechaISO) return null
  return Math.floor((Date.now() - new Date(fechaISO).getTime()) / (1000 * 60 * 60 * 24))
}

function ContadorCard({ estado, cantidad, cargando }) {
  const cfg = ESTADOS[estado]
  return (
    <Link
      to={`/ordenes?estado=${estado}`}
      className={`card border-l-4 ${cfg.color} flex items-center gap-3 hover:shadow-md active:scale-95 transition-all duration-150`}
    >
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${cfg.bg} ${cfg.text} flex-shrink-0`}>
        {cfg.icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xl font-bold text-dm-black leading-none">
          {cargando
            ? <span className="inline-block w-6 h-5 bg-gray-200 rounded animate-pulse" />
            : cantidad
          }
        </p>
        <p className="text-xs text-gray-500 mt-0.5 truncate">{cfg.label}</p>
      </div>
      <ChevronRight size={14} className="text-gray-300 flex-shrink-0" />
    </Link>
  )
}

function FilaOrden({ orden }) {
  const cfg = ESTADOS[orden.estado] ?? ESTADOS.recibido
  return (
    <Link
      to={`/ordenes/${orden.id}`}
      className="flex items-center justify-between py-3 px-3 hover:bg-gray-50 active:bg-gray-100 rounded-lg transition-colors"
    >
      <div className="min-w-0 flex-1">
        <p className="font-medium text-sm text-dm-black truncate">
          {orden.cliente?.nombre ?? 'Sin nombre'}
        </p>
        <p className="text-xs text-gray-400 mt-0.5 truncate">
          {orden.numeroOrden} · {orden.equipo ?? '—'}
        </p>
      </div>
      <span className={`ml-3 text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${cfg.bg} ${cfg.text}`}>
        {cfg.label}
      </span>
    </Link>
  )
}

function FilaAlerta({ orden, tipo }) {
  const referencia = orden.ultimaActualizacion ?? orden.fechaIngreso
  const dias = diasDesde(referencia)
  return (
    <Link
      to={`/ordenes/${orden.id}`}
      className="flex items-start gap-3 py-3 px-3 hover:bg-red-50 rounded-lg transition-colors"
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5
        ${tipo === 'inactiva' ? 'bg-red-100' : 'bg-yellow-100'}`}>
        {tipo === 'inactiva'
          ? <Clock size={14} className="text-red-500" />
          : <DollarSign size={14} className="text-yellow-600" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-dm-black truncate">
          {orden.numeroOrden} · {orden.cliente?.nombre}
        </p>
        <p className="text-xs text-gray-500 truncate">{orden.equipo}</p>
        <p className={`text-xs font-medium mt-0.5 ${tipo === 'inactiva' ? 'text-red-500' : 'text-yellow-600'}`}>
          {tipo === 'inactiva'
            ? `Sin actividad hace ${dias} día${dias !== 1 ? 's' : ''}`
            : `Precio: $${Number(orden.precio).toLocaleString('es-CO')} · pendiente revisión`
          }
        </p>
      </div>
      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 mt-0.5
        ${ESTADOS[orden.estado]?.bg} ${ESTADOS[orden.estado]?.text}`}>
        {ESTADOS[orden.estado]?.label}
      </span>
    </Link>
  )
}

function PanelAlertas({ alertas, cargando }) {
  const { inactivas, precioListo } = alertas
  const total = inactivas.length + precioListo.length

  if (cargando) return null
  if (total === 0) return (
    <div className="card border-l-4 border-green-400 flex items-center gap-3 mb-6">
      <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center flex-shrink-0">
        <Bell size={14} className="text-green-500" />
      </div>
      <p className="text-sm text-gray-500">Todo al día — sin alertas pendientes.</p>
    </div>
  )

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle size={15} className="text-red-500" />
        <h2 className="text-xs font-bold text-red-500 uppercase tracking-wider">
          Alertas ({total})
        </h2>
      </div>
      <div className="card border border-red-100 divide-y divide-gray-50 p-0 overflow-hidden">
        {inactivas.length > 0 && (
          <div className="px-4 py-2 bg-red-50">
            <p className="text-xs font-semibold text-red-600 flex items-center gap-1.5">
              <Clock size={11} /> SIN ACTIVIDAD EN +7 DÍAS ({inactivas.length})
            </p>
          </div>
        )}
        {inactivas.map(o => <FilaAlerta key={o.id} orden={o} tipo="inactiva" />)}

        {precioListo.length > 0 && (
          <div className="px-4 py-2 bg-yellow-50">
            <p className="text-xs font-semibold text-yellow-700 flex items-center gap-1.5">
              <DollarSign size={11} /> PRECIO CARGADO — PENDIENTE REVISIÓN ({precioListo.length})
            </p>
          </div>
        )}
        {precioListo.map(o => <FilaAlerta key={o.id} orden={o} tipo="precio" />)}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user, esAdmin, esEncargado } = useAuth()
  const { abierto, abrir, cerrar }     = useSidebar()
  const { alertas, total: totalAlertas, cargando: cargandoAlertas } = useAlertas()

  const [contadores, setContadores]   = useState({})
  const [recientes, setRecientes]     = useState([])
  const [citasHoy, setCitasHoy]       = useState(0)
  const [cargando, setCargando]       = useState(true)

  useEffect(() => {
    async function cargarDatos() {
      try {
        const [todas, citas] = await Promise.all([obtenerOrdenes(), obtenerCitas()])

        const counts = {}
        Object.keys(ESTADOS).forEach(e => {
          counts[e] = todas.filter(o => o.estado === e).length
        })
        setContadores(counts)
        setRecientes(todas.slice(0, 5))

        const hoy = new Date().toDateString()
        const hoyCount = citas.filter(c => {
          const fecha = c.fechaVisita ? new Date(c.fechaVisita).toDateString() : null
          return fecha === hoy && c.estado !== 'cancelada' && c.estado !== 'completada'
        }).length
        setCitasHoy(hoyCount)
      } catch (err) {
        console.warn('Error cargando dashboard:', err.message)
        const zeros = {}
        Object.keys(ESTADOS).forEach(e => { zeros[e] = 0 })
        setContadores(zeros)
      } finally {
        setCargando(false)
      }
    }
    cargarDatos()
  }, [])

  const totalActivos = (contadores.recibido ?? 0)
    + (contadores.en_diagnostico ?? 0)
    + (contadores.en_reparacion ?? 0)
    + (contadores.listo ?? 0)

  const nombreCorto = user?.nombre?.split(' ')[0] ?? 'Usuario'

  return (
    <div className="min-h-screen bg-gray-50 pb-safe">
      <Sidebar abierto={abierto} onCerrar={cerrar} />

      {/* Header */}
      <header className="bg-dm-black text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-lg">
        <div className="flex items-center gap-3">
          <button onClick={abrir} className="text-gray-300 hover:text-white cursor-pointer p-0.5" aria-label="Menú">
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <Store size={17} className="text-dm-yellow" />
            <span className="font-bold text-sm sm:text-base tracking-tight">D. Mariano & Sebas</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {(esAdmin || esEncargado) && totalAlertas > 0 && (
            <div className="relative">
              <Bell size={19} className="text-dm-yellow" />
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white text-[10px]
                               font-bold rounded-full flex items-center justify-center">
                {totalAlertas > 9 ? '9+' : totalAlertas}
              </span>
            </div>
          )}
          {(esAdmin || esEncargado) && (
            <Link
              to="/nueva-orden"
              className="flex items-center gap-1.5 bg-dm-yellow hover:bg-dm-yellow-dark text-dm-black
                         font-bold text-sm px-3 py-1.5 rounded-lg transition-colors active:scale-95"
            >
              <PlusCircle size={14} />
              <span className="hidden sm:inline">Nueva orden</span>
            </Link>
          )}
          <Link
            to="/mi-perfil"
            className="w-8 h-8 rounded-full bg-dm-black-soft border border-dm-black-light
                       flex items-center justify-center text-dm-yellow font-bold text-sm
                       hover:border-dm-yellow transition-colors"
          >
            {user?.nombre?.charAt(0).toUpperCase()}
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-5">

        {/* Saludo */}
        <div className="mb-5">
          <h1 className="text-xl font-bold text-dm-black">
            Hola, {nombreCorto}
          </h1>
          <p className="text-gray-400 text-sm mt-0.5">Resumen del taller.</p>
        </div>

        {/* Alertas — solo admin y encargado */}
        {(esAdmin || esEncargado) && (
          <PanelAlertas alertas={alertas} cargando={cargandoAlertas} />
        )}

        {/* Banners principales */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {/* Órdenes activas */}
          <div className="bg-dm-black rounded-xl p-4 flex flex-col justify-between min-h-[88px]">
            <p className="text-gray-400 text-xs font-medium">Órdenes activas</p>
            <div className="flex items-end justify-between mt-2">
              <p className="text-dm-yellow text-3xl font-bold leading-none">
                {cargando
                  ? <span className="inline-block w-10 h-8 bg-dm-black-soft rounded animate-pulse" />
                  : totalActivos
                }
              </p>
              <div className="w-9 h-9 rounded-xl bg-dm-yellow/10 flex items-center justify-center">
                <TrendingUp size={18} className="text-dm-yellow" />
              </div>
            </div>
          </div>

          {/* Citas de hoy */}
          <Link
            to="/citas"
            className="bg-white border border-gray-100 rounded-xl p-4 flex flex-col justify-between min-h-[88px]
                       hover:shadow-md active:scale-95 transition-all shadow-sm"
          >
            <p className="text-gray-400 text-xs font-medium">Citas hoy</p>
            <div className="flex items-end justify-between mt-2">
              <p className="text-dm-black text-3xl font-bold leading-none">
                {cargando
                  ? <span className="inline-block w-8 h-8 bg-gray-100 rounded animate-pulse" />
                  : citasHoy
                }
              </p>
              <div className="w-9 h-9 rounded-xl bg-dm-yellow/10 flex items-center justify-center">
                <CalendarDays size={18} className="text-dm-yellow" />
              </div>
            </div>
          </Link>
        </div>

        {/* Acciones rápidas */}
        {(esAdmin || esEncargado) && (
          <div className="grid grid-cols-2 gap-3 mb-6">
            <Link
              to="/nueva-orden"
              className="flex items-center gap-2.5 bg-dm-yellow hover:bg-dm-yellow-dark text-dm-black
                         font-semibold text-sm px-4 py-3 rounded-xl transition-colors active:scale-95"
            >
              <Wrench size={16} />
              Nueva orden
            </Link>
            <Link
              to="/nueva-cita"
              className="flex items-center gap-2.5 bg-white border border-gray-200 hover:border-dm-yellow
                         text-dm-black font-semibold text-sm px-4 py-3 rounded-xl transition-colors active:scale-95 shadow-sm"
            >
              <CalendarDays size={16} />
              Nueva cita
            </Link>
          </div>
        )}

        {/* Contadores por estado */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Por estado</h2>
          <Link to="/ordenes" className="text-xs text-dm-yellow font-semibold hover:underline">Ver todas</Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-7">
          {Object.keys(ESTADOS).map(estado => (
            <ContadorCard
              key={estado}
              estado={estado}
              cantidad={contadores[estado] ?? 0}
              cargando={cargando}
            />
          ))}
        </div>

        {/* Órdenes recientes */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Últimas órdenes</h2>
          <Link to="/ordenes" className="text-xs text-dm-yellow font-semibold hover:underline">Ver todas</Link>
        </div>
        <div className="card p-2 divide-y divide-gray-50">
          {cargando ? (
            <div className="space-y-4 py-3 px-1">
              {[1,2,3].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 bg-gray-100 rounded animate-pulse w-3/4" />
                    <div className="h-3 bg-gray-100 rounded animate-pulse w-1/2" />
                  </div>
                  <div className="w-16 h-5 bg-gray-100 rounded-full animate-pulse" />
                </div>
              ))}
            </div>
          ) : recientes.length === 0 ? (
            <div className="py-10 text-center text-gray-400 text-sm">
              <ClipboardList size={32} className="mx-auto mb-2 opacity-30" />
              <p>No hay órdenes todavía.</p>
              {(esAdmin || esEncargado) && (
                <Link to="/nueva-orden" className="text-dm-yellow hover:underline mt-1 inline-block font-medium text-sm">
                  Crear la primera
                </Link>
              )}
            </div>
          ) : (
            recientes.map(o => <FilaOrden key={o.id} orden={o} />)
          )}
        </div>

      </main>
    </div>
  )
}
