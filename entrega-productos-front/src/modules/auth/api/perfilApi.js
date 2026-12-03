import api from '../../../shared/api/clienteHttp'
import { mockChangePassword, mockUpdateMe } from '../../../shared/api/datosDemo'
import { resolveApiModes } from '../../../shared/config/modosApi'

const { authMocks } = resolveApiModes()

export function actualizarPerfil(payload) {
  if (authMocks) return mockUpdateMe(payload)
  return api.patch('/me', payload).then((response) => response.data)
}

export function cambiarContrasena(payload) {
  if (authMocks) return mockChangePassword(payload)
  return api.patch('/me/password', payload).then((response) => response.data)
}
