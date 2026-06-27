import { useEffect, useState } from 'react'
import { obtenerOrdenes } from '../services/ordenesService'

const ESTADOS_ACTIVOS = ['recibido', 'en_diagnostico', 'en_reparacion', 'listo']
const DIAS_INACTIVIDAD = 7

function diasDesde(fechaISO) {
  if (!fechaISO) return 999
  const diff = Date.now() - new Date(fechaISO).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

/**
 * Devuelve las alertas para encargado / admin:
 *  - inactivas: órdenes activas sin actualización en 7+ días
 *  - precioListo: órdenes donde el técnico acaba de cargar el precio (precio != null, estado no entregado/cancelado)
 */
export default function useAlertas() {
  const [alertas, setAlertas]   = useState({ inactivas: [], precioListo: [] })
  const [total, setTotal]       = useState(0)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    cargar()
    // Refresca cada 5 minutos
    const intervalo = setInterval(cargar, 5 * 60 * 1000)
    return () => clearInterval(intervalo)
  }, [])

  async function cargar() {
    try {
      const todas = await obtenerOrdenes()
      const activas = todas.filter(o => ESTADOS_ACTIVOS.includes(o.estado))

      // Órdenes sin ninguna actualización en 7+ días
      const inactivas = activas.filter(o => {
        const referencia = o.ultimaActualizacion ?? o.fechaIngreso
        return diasDesde(referencia) >= DIAS_INACTIVIDAD
      })

      // Órdenes donde el técnico ya cargó precio pero aún no están entregadas
      const precioListo = activas.filter(o =>
        o.precio != null && o.precio > 0
      )

      setAlertas({ inactivas, precioListo })
      setTotal(inactivas.length + precioListo.length)
    } catch {
      // silencioso
    } finally {
      setCargando(false)
    }
  }

  return { alertas, total, cargando, refrescar: cargar }
}
