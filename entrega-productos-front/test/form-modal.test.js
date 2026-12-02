import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import FormModal from '../src/shared/ui/FormModal.vue'

const fields = [
  { key: 'nombre', label: 'Nombre', required: true },
  { key: 'direccion', label: 'Dirección' },
]

function mountModal(props = {}) {
  return mount(FormModal, {
    props: {
      open: true,
      title: 'Nuevo tipo',
      fields,
      modelValue: { nombre: '', direccion: '' },
      ...props,
    },
  })
}

describe('Test 10 — FormModal', () => {
  it('no muestra nada cuando open es false', () => {
    const wrapper = mountModal({ open: false })

    expect(wrapper.find('[data-test="modal"]').exists()).toBe(false)
  })

  it('muestra el título y los campos definidos', () => {
    const wrapper = mountModal()

    expect(wrapper.find('h2').text()).toBe('Nuevo tipo')
    expect(wrapper.find('[data-test="field-nombre"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="field-direccion"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Nombre *')
  })

  it('emite update:modelValue al escribir', async () => {
    const wrapper = mountModal()

    await wrapper.find('[data-test="field-nombre"]').setValue('Alimentos')

    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ nombre: 'Alimentos' })
  })

  it('no envía y muestra un aviso corto por cada campo obligatorio', async () => {
    const wrapper = mountModal()

    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('[data-test="error-nombre"]').text()).toBe('Escribe nombre.')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('quita el aviso en cuanto el campo se llena', async () => {
    const wrapper = mountModal()

    await wrapper.find('form').trigger('submit')
    expect(wrapper.find('[data-test="error-nombre"]').exists()).toBe(true)

    await wrapper.find('[data-test="field-nombre"]').setValue('Alimentos')
    expect(wrapper.find('[data-test="error-nombre"]').exists()).toBe(false)
  })

  it('emite submit con los valores cargados', async () => {
    const wrapper = mountModal()

    await wrapper.find('[data-test="field-nombre"]').setValue('Alimentos')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')[0][0]).toMatchObject({
      nombre: 'Alimentos',
      direccion: '',
    })
  })

  it('emite close al cancelar', async () => {
    const wrapper = mountModal()

    await wrapper.find('[data-test="cancel"]').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('al crear no muestra acciones de estado ni de eliminar', () => {
    const wrapper = mountModal({ canToggleEstado: true, canDelete: true })

    expect(wrapper.find('[data-test="modal-actions"]').exists()).toBe(false)
  })

  it('en edición muestra desactivar y eliminar dentro del modal y emite la fila', async () => {
    const wrapper = mountModal({
      editing: { id: 3, nombre: 'Arroz', estado: true },
      canToggleEstado: true,
      canDelete: true,
    })

    expect(wrapper.find('[data-test="modal-actions"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="modal-toggle-estado"]').text()).toContain('Desactivar')
    expect(wrapper.find('[data-test="modal-delete"]').text()).toContain('Eliminar')

    await wrapper.find('[data-test="modal-toggle-estado"]').trigger('click')
    await wrapper.find('[data-test="modal-delete"]').trigger('click')

    expect(wrapper.emitted('toggle-estado')[0][0]).toMatchObject({ id: 3 })
    expect(wrapper.emitted('delete')[0][0]).toMatchObject({ id: 3 })
  })

  it('respeta canToggleRow y bloquea reactivar con la empresa suspendida', () => {
    const oculto = mountModal({
      editing: { id: 3, nombre: 'Arroz', estado: false },
      canToggleEstado: true,
      canToggleRow: () => false,
    })
    expect(oculto.find('[data-test="modal-toggle-estado"]').exists()).toBe(false)
    expect(oculto.find('[data-test="modal-delete"]').exists()).toBe(false)

    const bloqueado = mountModal({
      editing: { id: 3, nombre: 'Arroz', estado: false, empresa_estado: 'suspendida' },
      canToggleEstado: true,
    })
    expect(bloqueado.find('[data-test="modal-toggle-estado"]').text()).toContain('Activar')
    expect(bloqueado.find('[data-test="modal-toggle-estado"]').attributes('disabled')).toBeDefined()
  })

  it('oculta eliminar en el modal cuando canDeleteRow lo impide', () => {
    const wrapper = mountModal({
      editing: { id: 1, nombre: 'admin' },
      canDelete: true,
      canDeleteRow: (row) => row.nombre !== 'admin',
    })

    expect(wrapper.find('[data-test="modal-delete"]').exists()).toBe(false)
  })
})
