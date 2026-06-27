import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-xl shadow p-6 max-w-sm w-full text-center">
            <p className="text-red-500 font-semibold mb-2">Algo salió mal</p>
            <p className="text-sm text-gray-400 mb-4 font-mono break-all">
              {this.state.error?.message ?? 'Error desconocido'}
            </p>
            <button
              onClick={() => { this.setState({ error: null }); window.location.href = '/dashboard' }}
              className="bg-dm-black text-dm-yellow font-semibold px-4 py-2 rounded-lg text-sm cursor-pointer"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
