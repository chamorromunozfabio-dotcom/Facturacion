/** Evento liviano para que Estadísticas se refresque tras cambios en otros módulos. */
const EVENTO_CAMBIO = 'plataforma:datos-actualizados'

export function notificarCambioPlataforma() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENTO_CAMBIO))
  }
}

export function suscribirCambioPlataforma(callback) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(EVENTO_CAMBIO, callback)
  return () => window.removeEventListener(EVENTO_CAMBIO, callback)
}
