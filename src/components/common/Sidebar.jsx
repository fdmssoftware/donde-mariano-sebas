import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  Users,
  Settings,
  LogOut,
  X,
  Wrench,
  UserCircle,
  CalendarDays,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import useAlertas from '../../hooks/useAlertas'

const BADGE_ROL = {
  admin:     { label: 'Admin',     cls: 'bg-dm-yellow text-dm-black' },
  encargado: { label: 'Encargado', cls: 'bg-blue-500 text-white' },
  tecnico:   { label: 'Técnico',   cls: 'bg-gray-500 text-white' },
}

export default function Sidebar({ abierto, onCerrar }) {
  const { user, logout, esAdmin, esEncargado } = useAuth()
  const { showToast }             = useToast()
  const navigate                  = useNavigate()
  const { total: totalAlertas }   = useAlertas()

  async function handleLogout() {
    await logout()
    showToast('Sesión cerrada', 'info')
    navigate('/login')
  }

  const badge = BADGE_ROL[user?.rol] ?? BADGE_ROL.tecnico

  const links = [
    {
      to:     '/dashboard',
      icon:   <LayoutDashboard size={18} />,
      label:  'Dashboard',
      roles:  null, // todos
    },
    {
      to:     '/ordenes',
      icon:   <ClipboardList size={18} />,
      label:  'Órdenes de trabajo',
      roles:  null,
    },
    {
      to:     '/nueva-orden',
      icon:   <PlusCircle size={18} />,
      label:  'Nueva orden',
      roles:  ['admin', 'encargado'],
    },
    {
      to:     '/citas',
      icon:   <CalendarDays size={18} />,
      label:  'Servicios a domicilio',
      roles:  null,
    },
    {
      to:     '/nueva-cita',
      icon:   <PlusCircle size={18} />,
      label:  'Nueva cita',
      roles:  ['admin', 'encargado'],
    },
    {
      to:     '/usuarios',
      icon:   <Users size={18} />,
      label:  'Usuarios',
      roles:  ['admin'],
    },
    {
      to:     '/configuracion',
      icon:   <Settings size={18} />,
      label:  'Configuración',
      roles:  ['admin'],
    },
  ]

  // Filtra links según rol
  const linksVisibles = links.filter(l => !l.roles || l.roles.includes(user?.rol))

  return (
    <>
      {/* Overlay blur */}
      {abierto && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm"
          onClick={onCerrar}
        />
      )}

      {/* Panel sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-full w-64 z-40 bg-dm-black
          flex flex-col
          transform transition-transform duration-300 ease-in-out
          ${abierto ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-dm-black-light">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-dm-black-soft border border-dm-black-light overflow-hidden flex items-center justify-center">
              <img
                src="/logo.png"
                alt="Logo"
                className="w-full h-full object-contain"
                onError={e => {
                  e.currentTarget.style.display = 'none'
                  e.currentTarget.nextSibling.style.display = 'block'
                }}
              />
              <Wrench size={14} className="hidden text-dm-yellow" />
            </div>
            <span className="text-white font-semibold text-sm">D. Mariano & Sebas</span>
          </div>
          <button
            onClick={onCerrar}
            className="text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Info usuario */}
        <NavLink
          to="/mi-perfil"
          onClick={onCerrar}
          className="px-4 py-4 border-b border-dm-black-light flex items-center gap-3 hover:bg-dm-black-soft transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-dm-black-soft border border-dm-black-light flex items-center justify-center flex-shrink-0">
            <span className="text-dm-yellow font-bold text-sm">
              {user?.nombre?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white font-medium text-sm truncate">{user?.nombre}</p>
            <p className="text-gray-500 text-xs truncate">{user?.email}</p>
            <span className={`inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded-full ${badge.cls}`}>
              {badge.label}
            </span>
          </div>
          <UserCircle size={16} className="text-gray-500 flex-shrink-0" />
        </NavLink>

        {/* Navegación */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {linksVisibles.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={onCerrar}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150
                 ${isActive
                   ? 'bg-dm-yellow text-dm-black'
                   : 'text-gray-300 hover:bg-dm-black-soft hover:text-white'
                 }`
              }
            >
              {link.icon}
              <span className="flex-1">{link.label}</span>
              {/* Badge de alertas en Dashboard */}
              {link.to === '/dashboard' && (esAdmin || esEncargado) && totalAlertas > 0 && (
                <span className="w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center flex-shrink-0">
                  {totalAlertas > 9 ? '9+' : totalAlertas}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 py-4 border-t border-dm-black-light">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium
                       text-gray-400 hover:bg-red-900/30 hover:text-red-400 transition-colors duration-150 cursor-pointer"
          >
            <LogOut size={18} />
            Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  )
}
