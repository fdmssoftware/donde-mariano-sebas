import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import ErrorBoundary from './components/common/ErrorBoundary'
import ProtectedRoute from './components/common/ProtectedRoute'

const Login        = lazy(() => import('./components/auth/Login'))
const Dashboard    = lazy(() => import('./components/dashboard/Dashboard'))
const Usuarios     = lazy(() => import('./components/usuarios/Usuarios'))
const OrdenesLista = lazy(() => import('./components/ordenes/OrdenesLista'))
const NuevaOrden   = lazy(() => import('./components/ordenes/NuevaOrden'))
const OrdenDetalle = lazy(() => import('./components/ordenes/OrdenDetalle'))
const MiPerfil     = lazy(() => import('./components/profile/MiPerfil'))
const CitasLista   = lazy(() => import('./components/citas/CitasLista'))
const NuevaCita    = lazy(() => import('./components/citas/NuevaCita'))
const CitaDetalle  = lazy(() => import('./components/citas/CitaDetalle'))

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-8 h-8 border-4 border-dm-yellow border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

function Proximamente({ titulo }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <p className="text-4xl mb-3">🚧</p>
        <h1 className="text-xl font-bold text-dm-black">{titulo}</h1>
        <p className="text-gray-400 text-sm mt-1">En construcción — próximo bloque</p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <ToastProvider>
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/login" element={<Login />} />

                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/ordenes"   element={<ProtectedRoute><OrdenesLista /></ProtectedRoute>} />
                <Route path="/ordenes/:id" element={<ProtectedRoute><OrdenDetalle /></ProtectedRoute>} />
                <Route path="/nueva-orden" element={<ProtectedRoute roles={['admin','encargado']}><NuevaOrden /></ProtectedRoute>} />
                <Route path="/mi-perfil" element={<ProtectedRoute><MiPerfil /></ProtectedRoute>} />
                <Route path="/usuarios"  element={<ProtectedRoute roles={['admin']}><Usuarios /></ProtectedRoute>} />
                <Route path="/citas"     element={<ProtectedRoute><CitasLista /></ProtectedRoute>} />
                <Route path="/citas/:id" element={<ProtectedRoute><CitaDetalle /></ProtectedRoute>} />
                <Route path="/nueva-cita" element={<ProtectedRoute roles={['admin','encargado']}><NuevaCita /></ProtectedRoute>} />
                <Route path="/configuracion" element={<ProtectedRoute roles={['admin']}><Proximamente titulo="Configuración" /></ProtectedRoute>} />

                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
