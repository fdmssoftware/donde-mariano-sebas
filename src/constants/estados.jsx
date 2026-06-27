import {
  ClipboardList, Clock, Wrench, CheckCircle2, PackageCheck, XCircle,
} from 'lucide-react'

export const ESTADOS = {
  recibido:       { label: 'Recibido',          color: 'border-blue-400',   bg: 'bg-blue-50',   text: 'text-blue-700',   icon: <ClipboardList size={20} /> },
  en_diagnostico: { label: 'En diagnóstico',    color: 'border-purple-400', bg: 'bg-purple-50', text: 'text-purple-700', icon: <Clock         size={20} /> },
  en_reparacion:  { label: 'En reparación',     color: 'border-yellow-400', bg: 'bg-yellow-50', text: 'text-yellow-700', icon: <Wrench        size={20} /> },
  listo:          { label: 'Listo para retiro', color: 'border-green-400',  bg: 'bg-green-50',  text: 'text-green-700',  icon: <CheckCircle2  size={20} /> },
  entregado:      { label: 'Entregado',         color: 'border-gray-400',   bg: 'bg-gray-50',   text: 'text-gray-600',   icon: <PackageCheck  size={20} /> },
  cancelado:      { label: 'Cancelado',         color: 'border-red-400',    bg: 'bg-red-50',    text: 'text-red-600',    icon: <XCircle       size={20} /> },
}
