import { useState } from 'react'

export default function useSidebar() {
  const [abierto, setAbierto] = useState(false)
  const abrir   = () => setAbierto(true)
  const cerrar  = () => setAbierto(false)
  const toggler = () => setAbierto(v => !v)
  return { abierto, abrir, cerrar, toggler }
}
