import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FormModal from '../src/shared/ui/FormModal.vue'
import { mockCambiarEstadoEmpresa, mockList, mockUpdate } from '../src/shared/api/datosDemo'

describe('Cascada y bloqueo de estado por empresa', () => {
  it('suspende en cascada y restaura el estado previo al reactivar la empresa', async () => {
    await mockUpdate('tipos', 2, { estado: false })

    await mockCambiarEstadoEmpresa(1, { estado: 'suspendida' })

    const usuarios = await mockList('usuarios', { empresa_id: 1, limit: 20 })
    const bodegas = await mockList('bodegas', { empresa_id: 1, limit: 20 })
    const tipos = await mockList('tipos', { empresa_id: 1, limit: 20 })
    const usuariosEmpresa = usuarios.data.filter((u) => Number(u.empresa_id) === 1)

    expect(usuariosEmpresa.length).toBeGreaterThan(0)
    expect(usuariosEmpresa.every((u) => u.estado === false && u.empresa_estado === 'suspendida')).toBe(true)
    expect(bodegas.data.every((b) => b.estado === false && b.empresa_estado === 'suspendida')).toBe(true)
    expect(tipos.data.every((t) => t.estado === false && t.empresa_estado === 'suspendida')).toBe(true)

    await expect(mockUpdate('bodegas', 1, { estado: true })).rejects.toThrow(/empresa está suspendida/i)

    await mockCambiarEstadoEmpresa(1, { estado: 'activa' })

    const tiposReactivados = await mockList('tipos', { empresa_id: 1, limit: 20 })
    const tipo1 = tiposReactivados.data.find((t) => t.id === 1)
    const tipo2 = tiposReactivados.data.find((t) => t.id === 2)
    expect(tipo1.estado).toBe(true)
    expect(tipo2.estado).toBe(false)
  })

  it('deshabilita el botón Activar en el modal de edición cuando la empresa está suspendida', () => {
    const wrapper = mount(FormModal, {
      props: {
        open: true,
        title: 'Editar bodega',
        fields: [{ key: 'nombre', label: 'Nombre' }],
        modelValue: { nombre: '' },
        editing: { id: 1, nombre: 'Bodega Central', estado: false, empresa_estado: 'suspendida' },
        canToggleEstado: true,
      },
    })

    expect(wrapper.find('[data-test="modal-toggle-estado"]').attributes('disabled')).toBeDefined()
  })
})
