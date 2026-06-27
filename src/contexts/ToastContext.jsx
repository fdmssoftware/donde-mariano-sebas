import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle, XCircle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

const ICONOS = {
  success: <CheckCircle size={18} className="text-green-500" />,
  error:   <XCircle    size={18} className="text-red-500" />,
  info:    <Info       size={18} className="text-dm-yellow" />,
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const showToast = useCallback((mensaje, tipo = 'info', duracion = 3500) => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, mensaje, tipo }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, duracion)
  }, [])

  function cerrar(id) {
    setToasts(prev => prev.filter(t => t.id !== id))
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Contenedor de toasts */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
        {toasts.map(t => (
          <div
            key={t.id}
            className="flex items-start gap-3 bg-white border border-gray-200 rounded-xl shadow-lg px-4 py-3
                       animate-[fadeInRight_0.2s_ease-out]"
          >
            <span className="mt-0.5 flex-shrink-0">{ICONOS[t.tipo]}</span>
            <p className="text-sm text-gray-700 flex-1">{t.mensaje}</p>
            <button
              onClick={() => cerrar(t.id)}
              className="text-gray-400 hover:text-gray-600 flex-shrink-0 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider')
  return ctx
}
