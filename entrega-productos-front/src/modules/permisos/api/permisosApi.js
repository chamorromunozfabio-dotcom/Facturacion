import { createCrudResource } from '../../gestion/api/crudApi'

const basePermisos = createCrudResource('permisos')

export default {
  ...basePermisos,
  list(params = {}) {
    return basePermisos.list({ estado: true, ...params })
  },
}
