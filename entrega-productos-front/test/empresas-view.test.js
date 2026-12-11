import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  list: vi.fn(),
  cambiarEstado: vi.fn(),
  cambiarContrasena: vi.fn(),
  remove: vi.fn(),
  update: vi.fn(),
}))

const registerApi = vi.hoisted(() => ({
  registrar: vi.fn(),
}))

const bodegasApi = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

const usuariosApi = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

const tiposApi = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('../src/modules/empresas/api/empresasApi', () => ({ default: api }))
vi.mock('../src/modules/auth/api/registroApi', () => registerApi)
vi.mock('../src/modules/catalogos/api/bodegasApi', () => ({ default: bodegasApi }))
vi.mock('../src/modules/catalogos/api/usuariosApi', () => ({ default: usuariosApi }))
vi.mock('../src/modules/catalogos/api/tiposApi', () => ({ default: tiposApi }))

import EmpresasView from '../src/modules/empresas/views/EmpresasView.vue'

const pendiente = {
  id: 2,
  razon_social: 'Comercializadora del Caribe S.A.S.',
  nit: '900987654-2',
  correo: 'contacto@caribe.com',
  telefono: '3009998877',
  direccion: 'Calle 84 # 45-20',
  representante: 'Carlos Mendoza',
  estado: 'pendiente',
  motivo_rechazo: null,
  fecha_registro: '2026-11-20T14:30:00',
  total_bodegueros: 0,
  total_bodegas: 0,
  total_facturas: 0,
}
const activa = {
  id: 1,
  razon_social: 'Distribuidora Andina S.A.S.',
  nit: '900123456-1',
  correo: 'empresa@entrega.com',
  estado: 'activa',
  motivo_rechazo: null,
  fecha_registro: '2026-11-10T09:00:00',
}
const suspendida = {
  id: 4,
  razon_social: 'Logística Nacional S.A.S.',
  nit: '900444555-6',
  correo: 'operaciones@logisticanacional.com',
  estado: 'suspendida',
  motivo_rechazo: null,
  fecha_registro: '2026-10-05T08:00:00',
}

function esperarDebounce() {
  return new Promise((resolve) => setTimeout(resolve, 350))
}

describe('Test 70 — Módulo Empresas (solo admin)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.history.replaceState(null, '', '/')
    api.list.mockResolvedValue({
      data: [pendiente, activa, suspendida],
      total: 3,
      page: 1,
      limit: 10,
    })
    api.cambiarEstado.mockImplementation((id, payload) => ({
      ...(id === pendiente.id ? pendiente : id === activa.id ? activa : suspendida),
      ...payload,
    }))
    bodegasApi.list.mockResolvedValue({
      data: [
        {
          id: 10,
          nombre: 'Bodega Norte',
          estado: 'activo',
          recibe_nombre: 'Juan Pérez',
          ciudad: 'Barranquilla',
          telefono: '3001112233',
          empresa_id: 2,
        },
      ],
    })
    usuariosApi.list.mockResolvedValue({
      data: [
        {
          id: 20,
          nombre: 'Laura Gómez',
          correo: 'laura@caribe.com',
          estado: 'activo',
          bodega_id: 10,
          bodega_nombre: 'Bodega Norte',
          empresa_id: 2,
        },
      ],
    })
    tiposApi.list.mockResolvedValue({ data: [] })
  })

  it('lista las empresas con su estado y botón de nueva empresa', async () => {
    const wrapper = mount(EmpresasView)
    await flushPromises()

    expect(api.list).toHaveBeenCalledWith({ q: '', page: 1, limit: 10 })
    expect(wrapper.text()).toContain('Comercializadora del Caribe S.A.S.')
    expect(wrapper.text()).toContain('Distribuidora Andina S.A.S.')
    expect(wrapper.text()).toContain('Logística Nacional S.A.S.')
    expect(wrapper.findAll('.status-badge')).toHaveLength(3)
    expect(wrapper.find('[data-test="create"]').text()).toContain('Nueva empresa')
  })

  it('filtra por estado desde el desplegable', async () => {
    const wrapper = mount(EmpresasView)
    await flushPromises()

    await wrapper.find('[data-test="estado-filter"]').setValue('pendiente')
    await esperarDebounce()
    await flushPromises()

    expect(api.list).toHaveBeenLastCalledWith({
      q: '',
      page: 1,
      limit: 10,
      estado: 'pendiente',
    })
  })

  it('busca con debounce de 300 ms', async () => {
    const wrapper = mount(EmpresasView)
    await flushPromises()

    await wrapper.find('[data-test="search"]').setValue('andina')
    expect(api.list).toHaveBeenCalledTimes(1)

    await esperarDebounce()
    await flushPromises()

    expect(api.list).toHaveBeenLastCalledWith({ q: 'andina', page: 1, limit: 10 })
  })

  it('aprueba una empresa pendiente desde el modal de editar en gestionar', async () => {
    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    expect(wrapper.find('[data-test="ver-detalle"]').exists()).toBe(false)

    await wrapper.find('[data-test="gestionar-empresa"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="editar-empresa-gestionada"]').trigger('click')

    const editarModal = wrapper.find('[data-test="empresa-editar-modal"]')
    expect(editarModal.find('[data-test="editar-aprobar"]').exists()).toBe(true)

    await editarModal.find('[data-test="editar-aprobar"]').trigger('click')
    await flushPromises()

    expect(api.cambiarEstado).toHaveBeenCalledWith(2, { estado: 'activa' })
    expect(wrapper.text()).toContain('fue aprobada y ya puede ingresar')
    expect(wrapper.find('[data-test="editar-suspender"]').exists()).toBe(true)
  })

  it('exige un motivo de mínimo 10 caracteres para rechazar', async () => {
    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    await wrapper.find('[data-test="gestionar-empresa"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="editar-empresa-gestionada"]').trigger('click')
    await wrapper.find('[data-test="editar-rechazar"]').trigger('click')

    const modal = wrapper.find('[data-test="empresa-rechazo-modal"]')
    expect(modal.exists()).toBe(true)
    expect(wrapper.find('[data-test="motivo-rechazo"]').attributes('maxlength')).toBe('255')

    const confirmar = wrapper.find('[data-test="rechazo-confirm"]')
    expect(confirmar.attributes('disabled')).toBeDefined()

    await wrapper.find('[data-test="motivo-rechazo"]').setValue('corto')
    expect(confirmar.attributes('disabled')).toBeDefined()

    await wrapper.find('[data-test="motivo-rechazo"]').setValue('a'.repeat(256))
    expect(confirmar.attributes('disabled')).toBeDefined()

    await wrapper.find('[data-test="motivo-rechazo"]').setValue('El NIT no coincide.')
    expect(confirmar.attributes('disabled')).toBeUndefined()

    await confirmar.trigger('click')
    await flushPromises()

    expect(api.cambiarEstado).toHaveBeenCalledWith(2, {
      estado: 'rechazada',
      motivo_rechazo: 'El NIT no coincide.',
    })
    expect(wrapper.text()).toContain('fue rechazada')
  })

  it('suspende una empresa activa y reactiva una suspendida desde editar', async () => {
    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    // Fila 2 = activa → suspender.
    await wrapper.findAll('[data-test="gestionar-empresa"]')[1].trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="editar-empresa-gestionada"]').trigger('click')
    await wrapper.find('[data-test="editar-suspender"]').trigger('click')
    await flushPromises()

    expect(api.cambiarEstado).toHaveBeenCalledWith(1, { estado: 'suspendida' })
    expect(wrapper.text()).toContain('quedó suspendida')

    await wrapper.find('[data-test="volver-empresas"]').trigger('click')
    await flushPromises()

    // Fila 3 = suspendida → reactivar.
    await wrapper.findAll('[data-test="gestionar-empresa"]')[2].trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="editar-empresa-gestionada"]').trigger('click')
    await wrapper.find('[data-test="editar-reactivar"]').trigger('click')
    await flushPromises()

    expect(api.cambiarEstado).toHaveBeenCalledWith(4, { estado: 'activa' })
    expect(wrapper.text()).toContain('fue reactivada')
  })

  it('muestra la ficha completa de la empresa dentro de editar antes de aprobarla', async () => {
    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    await wrapper.find('[data-test="gestionar-empresa"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="editar-empresa-gestionada"]').trigger('click')

    const editarModal = wrapper.find('[data-test="empresa-editar-modal"]')
    expect(editarModal.exists()).toBe(true)
    expect(editarModal.find('[data-test="field-representante"]').element.value).toBe('Carlos Mendoza')
    expect(editarModal.find('[data-test="field-telefono"]').element.value).toBe('3009998877')
    expect(editarModal.find('[data-test="field-direccion"]').element.value).toBe('Calle 84 # 45-20')
    expect(editarModal.text()).toContain('900987654-2')

    await editarModal.find('[data-test="editar-aprobar"]').trigger('click')
    await flushPromises()

    expect(api.cambiarEstado).toHaveBeenCalledWith(2, { estado: 'activa' })
  })

  it('el admin puede crear y activar una nueva empresa desde Empresas', async () => {
    registerApi.registrar.mockResolvedValueOnce({
      empresa: { id: 10, razon_social: 'Andina Nueva S.A.S.', estado: 'pendiente' },
    })

    const wrapper = mount(EmpresasView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    const modal = wrapper.find('[data-test="empresa-crear-modal"]')
    expect(modal.exists()).toBe(true)

    await modal.find('[data-test="empresa-field-razon_social"]').setValue('Andina Nueva S.A.S.')
    await modal.find('[data-test="empresa-field-nit"]').setValue('900555666-1')
    await modal.find('[data-test="empresa-field-telefono"]').setValue('3001112233')
    await modal.find('[data-test="empresa-field-direccion"]').setValue('Calle 50 # 10-20')
    await modal.find('[data-test="empresa-field-representante"]').setValue('Laura Ríos')
    await modal.find('[data-test="empresa-field-correo"]').setValue('laura@andinanueva.com')
    await modal.find('[data-test="empresa-field-contrasena"]').setValue('Empresa123*')
    await modal.find('[data-test="empresa-field-confirmar"]').setValue('Empresa123*')

    await modal.find('form').trigger('submit')
    await flushPromises()

    expect(registerApi.registrar).toHaveBeenCalledWith({
      tipo: 'empresa',
      razon_social: 'Andina Nueva S.A.S.',
      nit: '900555666-1',
      telefono: '3001112233',
      direccion: 'Calle 50 # 10-20',
      representante: 'Laura Ríos',
      correo: 'laura@andinanueva.com',
      contrasena: 'Empresa123*',
    })
    expect(api.cambiarEstado).toHaveBeenCalledWith(10, { estado: 'activa' })
    expect(wrapper.text()).toContain('fue creada y activada')
  })

  it('permite eliminar una empresa sin facturas mostrando bodegueros y bodegas a borrar', async () => {
    api.list.mockResolvedValueOnce({
      data: [
        { ...pendiente, total_bodegueros: 2, total_bodegas: 1, total_facturas: 0 },
        { ...activa, total_bodegueros: 1, total_bodegas: 1, total_facturas: 4 },
      ],
      total: 2,
      page: 1,
      limit: 10,
    })
    api.remove.mockResolvedValueOnce({})

    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    // Solo el modal de edición de la empresa sin facturas ofrece Eliminar.
    await wrapper.findAll('[data-test="gestionar-empresa"]')[0].trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="editar-empresa-gestionada"]').trigger('click')
    expect(wrapper.find('[data-test="editar-eliminar"]').exists()).toBe(true)

    await wrapper.find('[data-test="editar-eliminar"]').trigger('click')
    const confirm = wrapper.find('[data-test="confirm-delete"]')
    expect(confirm.exists()).toBe(true)
    expect(confirm.text()).toContain('2 bodegueros y 1 bodegas')

    await wrapper.find('[data-test="confirm"]').trigger('click')
    await flushPromises()

    expect(api.remove).toHaveBeenCalledWith(2)
    expect(wrapper.text()).toContain('fue eliminada definitivamente')
  })

  it('el modal de edición de una empresa con facturas no ofrece eliminar', async () => {
    api.list.mockResolvedValueOnce({
      data: [{ ...activa, total_bodegueros: 1, total_bodegas: 1, total_facturas: 4 }],
      total: 1,
      page: 1,
      limit: 10,
    })

    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    await wrapper.find('[data-test="gestionar-empresa"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="editar-empresa-gestionada"]').trigger('click')

    expect(wrapper.find('[data-test="editar-eliminar"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="editar-suspender"]').exists()).toBe(true)
  })

  it('el admin edita los datos de una empresa desde gestionar', async () => {
    api.update.mockResolvedValueOnce({ id: 2 })

    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    await wrapper.find('[data-test="gestionar-empresa"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="editar-empresa-gestionada"]').trigger('click')

    // El NIT se muestra como dato informativo, no editable.
    const modal = wrapper.find('[data-test="empresa-editar-modal"]')
    expect(modal.exists()).toBe(true)
    expect(modal.find('[data-test="field-representante"]').element.value).toBe('Carlos Mendoza')

    await modal.find('[data-test="field-representante"]').setValue('María Fernanda')
    await modal.find('[data-test="field-telefono"]').setValue('3114445566')
    await modal.find('form').trigger('submit')
    await flushPromises()

    expect(api.update).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ representante: 'María Fernanda', telefono: '3114445566' }),
    )
    expect(wrapper.text()).toContain('quedó actualizada')
  })

  it('el admin puede cambiar la contraseña de una empresa desde el mismo modal de editar', async () => {
    api.cambiarContrasena.mockResolvedValueOnce({ detail: 'Contraseña actualizada correctamente' })

    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    await wrapper.find('[data-test="gestionar-empresa"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="editar-empresa-gestionada"]').trigger('click')
    await wrapper.find('[data-test="tab-editar-contrasena"]').trigger('click')

    const modal = wrapper.find('[data-test="empresa-editar-modal"]')
    expect(modal.exists()).toBe(true)
    await modal.find('[data-test="field-contrasena_nueva"]').setValue('NuevaEmpresa123*')
    await modal.find('[data-test="field-confirmar"]').setValue('NuevaEmpresa123*')
    await modal.find('form').trigger('submit')
    await flushPromises()

    expect(api.cambiarContrasena).toHaveBeenCalledWith(2, {
      contrasena_nueva: 'NuevaEmpresa123*',
    })
    expect(wrapper.text()).toContain('Contraseña de "Comercializadora del Caribe S.A.S." actualizada.')
  })

  it('entra a gestionar una empresa mostrando sus pestañas de Bodegas y Productos y permite volver', async () => {
    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    expect(wrapper.find('h1').text()).toBe('Empresas')
    expect(wrapper.find('[data-test="tab-bodegas"]').exists()).toBe(false)

    await wrapper.find('[data-test="gestionar-empresa"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-test="empresa-gestion-panel"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="empresa-gestion-header"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="empresa-gestion-header"]').text()).toContain('900987654-2')
    expect(wrapper.find('[data-test="empresa-gestion-footer"]').exists()).toBe(false)
    expect(wrapper.find('h1').text()).toBe('Comercializadora del Caribe S.A.S.')
    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.find('.crud-page__header').exists()).toBe(false)
    expect(wrapper.find('table').exists()).toBe(false)
    expect(wrapper.find('.pagination').exists()).toBe(false)
    expect(wrapper.find('[data-test="tab-bodegas"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="tab-bodegueros"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="tab-productos"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="editar-empresa-gestionada"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="contrasena-empresa-gestionada"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-test="recurso-card"]')).toHaveLength(1)
    expect(wrapper.find('[data-test="gestion-cards-grid"]').text()).toContain('Bodega Norte')

    await wrapper.find('[data-test="gestion-search"]').setValue('inexistente')
    expect(wrapper.findAll('[data-test="recurso-card"]')).toHaveLength(0)
    expect(wrapper.find('[data-test="gestion-empty-state"]').exists()).toBe(true)
    await wrapper.find('[data-test="gestion-search"]').setValue('')

    await wrapper.find('[data-test="tab-bodegueros"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('h1').text()).toBe('Comercializadora del Caribe S.A.S.')
    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.find('.crud-page__header').exists()).toBe(false)
    expect(wrapper.findAll('[data-test="recurso-card"]')).toHaveLength(1)
    expect(wrapper.find('[data-test="gestion-cards-grid"]').text()).toContain('Laura Gómez')

    await wrapper.find('[data-test="tab-productos"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('h1').text()).toBe('Comercializadora del Caribe S.A.S.')
    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.find('.crud-page__header').exists()).toBe(false)
    expect(wrapper.find('[data-test="gestion-empty-state"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="gestion-empty-state"]').text()).toContain(
      'Aún no hay productos registrados',
    )

    await wrapper.find('[data-test="volver-empresas"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('h1').text()).toBe('Empresas')
    expect(window.location.search).toBe('')
  })

  it('mantiene la empresa gestionada y la pestaña activa al recargar la página', async () => {
    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    await wrapper.find('[data-test="gestionar-empresa"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="tab-bodegueros"]').trigger('click')
    await flushPromises()

    expect(window.location.search).toContain('empresa=2')
    expect(window.location.search).toContain('seccion=bodegueros')

    // Simular recarga (nuevo montaje conservando la URL actual).
    wrapper.unmount()
    const reloaded = mount(EmpresasView)
    await flushPromises()

    expect(reloaded.find('[data-test="empresa-gestion-panel"]').exists()).toBe(true)
    expect(reloaded.find('h1').text()).toBe('Comercializadora del Caribe S.A.S.')
    expect(reloaded.find('[data-test="gestion-cards-grid"]').text()).toContain('Laura Gómez')
  })

  it('pagina los productos en lotes de 12 cuando la empresa supera ese límite', async () => {
    tiposApi.list.mockImplementation(async ({ page = 1 }) => {
      if (page === 2) {
        return {
          data: [
            { id: 13, nombre: 'Producto 13', bodega_id: 10, bodega_nombre: 'Bodega Norte' },
            { id: 14, nombre: 'Producto 14', bodega_id: 10, bodega_nombre: 'Bodega Norte' },
            { id: 15, nombre: 'Producto 15', bodega_id: 10, bodega_nombre: 'Bodega Norte' },
          ],
          total: 15,
        }
      }
      return {
        data: Array.from({ length: 12 }, (_, i) => ({
          id: i + 1,
          nombre: `Producto ${i + 1}`,
          bodega_id: 10,
          bodega_nombre: 'Bodega Norte',
        })),
        total: 15,
      }
    })

    setActivePinia(createPinia())
    const wrapper = mount(EmpresasView)
    await flushPromises()

    await wrapper.find('[data-test="gestionar-empresa"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="tab-productos"]').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('[data-test="recurso-card"]')).toHaveLength(12)
    expect(wrapper.find('[data-test="productos-pager"]').text()).toContain('Mostrando 1-12 de 15')

    await wrapper.find('[data-test="productos-next"]').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('[data-test="recurso-card"]')).toHaveLength(3)
    expect(wrapper.find('[data-test="productos-pager"]').text()).toContain('Mostrando 13-15 de 15')
  })
})
