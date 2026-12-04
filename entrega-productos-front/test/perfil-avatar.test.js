import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const pushMock = vi.hoisted(() => vi.fn())

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ push: pushMock }),
  }
})

const perfilApi = vi.hoisted(() => ({
  actualizarPerfil: vi.fn(),
  cambiarContrasena: vi.fn(),
}))
const bodegasApi = vi.hoisted(() => ({
  list: vi.fn(),
}))

vi.mock('../src/modules/auth/api/perfilApi', () => perfilApi)
vi.mock('../src/modules/catalogos/api/bodegasApi', () => ({ default: bodegasApi }))

import UserAvatarMenu from '../src/modules/layout/components/UserAvatarMenu.vue'
import PerfilView from '../src/modules/auth/views/PerfilView.vue'
import { useAuthStore } from '../src/modules/auth/store/authStore'
import router from '../src/router'

describe('UserAvatarMenu y PerfilView (incluye datos de empresa en Mi perfil)', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
    bodegasApi.list.mockResolvedValue({ data: [] })
  })

  it('UserAvatarMenu muestra Mi perfil y el badge de empresa cuando aplica (sin Mi empresa)', async () => {
    for (const rol of ['admin', 'bodeguero', 'cliente']) {
      useAuthStore().saveSession('tok', { nombre: 'Usuario Prueba', correo: 'u@test.com', rol })
      const wrapper = mount(UserAvatarMenu)
      await wrapper.find('[data-test="avatar-trigger"]').trigger('click')

      expect(wrapper.find('[data-test="menu-mi-perfil"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="menu-mi-empresa"]').exists()).toBe(false)
      wrapper.unmount()
    }

    useAuthStore().saveSession('tok', {
      nombre: 'Ana Empresa',
      correo: 'empresa@test.com',
      rol: 'empresa',
      empresa: { id: 1, razon_social: 'Andina S.A.S.', estado: 'activa' },
    })
    const empresaWrapper = mount(UserAvatarMenu)
    await empresaWrapper.find('[data-test="avatar-trigger"]').trigger('click')

    expect(empresaWrapper.find('[data-test="avatar-empresa-badge"]').text()).toBe('Andina S.A.S.')
    expect(empresaWrapper.find('[data-test="menu-mi-empresa"]').exists()).toBe(false)

    await empresaWrapper.find('[data-test="menu-mi-perfil"]').trigger('click')
    expect(pushMock).toHaveBeenCalledWith('/perfil')
  })

  it('PerfilView valida teléfono numérico, coincidencia de contraseñas y botones deshabilitados', async () => {
    useAuthStore().saveSession('tok', {
      nombre: 'Carlos Ruiz',
      correo: 'carlos@test.com',
      rol: 'bodeguero',
      numero_documento: '10203040',
      telefono: '3001234567',
      direccion: 'Calle 10 # 20-30',
    })
    perfilApi.actualizarPerfil.mockResolvedValue({ telefono: '3119998877', direccion: 'Carrera 5 # 1-2' })
    perfilApi.cambiarContrasena.mockResolvedValue({ detail: 'OK' })

    const wrapper = mount(PerfilView)

    expect(wrapper.find('[data-test="btn-guardar-perfil"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-test="btn-guardar-pass"]').attributes('disabled')).toBeDefined()

    const telInput = wrapper.find('[data-test="perfil-telefono"]')
    await telInput.setValue('311abc9998877')
    expect(telInput.element.value).toBe('3119998877')

    await wrapper.find('[data-test="perfil-direccion"]').setValue('Carrera 5 # 1-2')
    expect(wrapper.find('[data-test="btn-guardar-perfil"]').attributes('disabled')).toBeUndefined()

    await wrapper.find('[data-test="perfil-datos"] form').trigger('submit')
    await flushPromises()
    expect(perfilApi.actualizarPerfil).toHaveBeenCalledWith({
      telefono: '3119998877',
      direccion: 'Carrera 5 # 1-2',
    })

    await wrapper.find('[data-test="pass-actual"]').setValue('Clave123*')
    await wrapper.find('[data-test="pass-nueva"]').setValue('NuevaClave123*')
    await wrapper.find('[data-test="pass-confirmar"]').setValue('OtraClave123*')

    expect(wrapper.find('[data-test="error-pass-confirmar"]').text()).toContain('no coinciden')
    expect(wrapper.find('[data-test="btn-guardar-pass"]').attributes('disabled')).toBeDefined()

    await wrapper.find('[data-test="pass-confirmar"]').setValue('NuevaClave123*')
    expect(wrapper.find('[data-test="btn-guardar-pass"]').attributes('disabled')).toBeUndefined()

    await wrapper.find('[data-test="perfil-seguridad"] form').trigger('submit')
    await flushPromises()
    expect(perfilApi.cambiarContrasena).toHaveBeenCalledWith({
      contrasena_actual: 'Clave123*',
      contrasena_nueva: 'NuevaClave123*',
    })
  })

  it('PerfilView muestra y permite editar los datos de empresa para rol "empresa" sin ruta /mi-empresa', async () => {
    expect(router.getRoutes().some((r) => r.path === '/mi-empresa' || r.name === 'mi-empresa')).toBe(false)

    const empresaData = {
      id: 1,
      razon_social: 'Distribuidora Andina S.A.S.',
      nit: '900123456-1',
      representante: 'Ana Torres',
      correo: 'empresa@entrega.com',
      telefono: '3001234567',
      direccion: 'Calle 10 # 20-30',
      estado: 'activa',
      total_bodegas: 2,
      total_bodegueros: 3,
    }
    perfilApi.actualizarPerfil.mockResolvedValue({
      empresa: { ...empresaData, representante: 'Laura Gómez', telefono: '3101112233' },
    })

    useAuthStore().saveSession('tok', {
      nombre: 'Empresa Demo',
      correo: 'empresa@entrega.com',
      rol: 'empresa',
      empresa: empresaData,
    })

    const wrapper = mount(PerfilView)
    await flushPromises()

    expect(wrapper.find('[data-test="perfil-datos"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="perfil-empresa"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="perfil-seguridad"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('900123456-1')
    expect(wrapper.text()).toContain('2 bodegas · 3 bodegueros')
    expect(wrapper.find('[data-test="btn-guardar-empresa"]').attributes('disabled')).toBeDefined()

    await wrapper.find('[data-test="empresa-representante"]').setValue('Laura Gómez')
    await wrapper.find('[data-test="empresa-telefono"]').setValue('3101112233')
    expect(wrapper.find('[data-test="btn-guardar-empresa"]').attributes('disabled')).toBeUndefined()

    await wrapper.find('[data-test="perfil-empresa-form"]').trigger('submit')
    await flushPromises()

    expect(perfilApi.actualizarPerfil).toHaveBeenCalledWith({
      razon_social: 'Distribuidora Andina S.A.S.',
      representante: 'Laura Gómez',
      correo: 'empresa@entrega.com',
      telefono: '3101112233',
      direccion: 'Calle 10 # 20-30',
    })
    expect(useAuthStore().user.empresa.representante).toBe('Laura Gómez')
  })

  it('PerfilView muestra empresa y bodega asignada para bodeguero en Datos de cuenta', async () => {
    useAuthStore().saveSession('tok', {
      id: 152,
      nombre: 'Carlos Ramírez',
      correo: 'carlos.ramirez@demo-entrega.com',
      rol: 'bodeguero',
      empresa: { id: 11, razon_social: 'Distribuidora Andina S.A.S.', estado: 'activa' },
    })
    bodegasApi.list.mockResolvedValue({
      data: [
        { id: 112, nombre: 'Bodega Andina Norte', bodeguero_id: 152, empresa_nombre: 'Distribuidora Andina S.A.S.' },
        { id: 113, nombre: 'Bodega Andina Sur', bodeguero_id: null },
      ],
    })

    const wrapper = mount(PerfilView)
    await flushPromises()

    expect(wrapper.find('[data-test="perfil-empresa-nombre"]').text()).toBe('Distribuidora Andina S.A.S.')
    expect(wrapper.find('[data-test="perfil-bodega-nombre"]').text()).toBe('Bodega Andina Norte')
  })

  it('PerfilView muestra "Sin bodega asignada" si el bodeguero no tiene bodega', async () => {
    useAuthStore().saveSession('tok', {
      id: 152,
      nombre: 'Carlos Ramírez',
      correo: 'carlos.ramirez@demo-entrega.com',
      rol: 'bodeguero',
      empresa_nombre: 'Distribuidora Andina S.A.S.',
    })
    bodegasApi.list.mockResolvedValue({
      data: [{ id: 112, nombre: 'Bodega Andina Norte', bodeguero_id: null }],
    })

    const wrapper = mount(PerfilView)
    await flushPromises()

    expect(wrapper.find('[data-test="perfil-empresa-nombre"]').text()).toBe('Distribuidora Andina S.A.S.')
    expect(wrapper.find('[data-test="perfil-bodega-nombre"]').text()).toBe('Sin bodega asignada')
  })
})
