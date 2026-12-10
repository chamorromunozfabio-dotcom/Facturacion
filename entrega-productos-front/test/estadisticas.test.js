import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { readFileSync } from 'node:fs'

import { CATALOGO_PERMISOS, claveDelNombreBackend, tienePermiso } from '../src/shared/config/reglasPermisos'
import { menuItems, visibleMenuFor } from '../src/shared/config/menuNavegacion'
import { getResumen } from '../src/modules/estadisticas/api/estadisticasApi'
import estadisticasApi from '../src/modules/estadisticas/api/estadisticasApi'
import {
  esSerieBarras,
  esSerieLinea,
  formatearValor,
  maximoDe,
  normalizarResumen,
  rangoInvalido,
  rangoPorDefecto,
} from '../src/modules/estadisticas/utils/formatoEstadisticas'
import { getErrorMessage } from '../src/shared/api/clienteHttp'
import { useEstadisticas } from '../src/modules/estadisticas/composables/useEstadisticas'
import { notificarCambioPlataforma } from '../src/shared/utils/eventosPlataforma'
import EstadisticasView from '../src/modules/estadisticas/views/EstadisticasView.vue'
import GraficoActividadMensual from '../src/modules/estadisticas/components/GraficoActividadMensual.vue'
import TarjetasIndicadores from '../src/modules/estadisticas/components/TarjetasIndicadores.vue'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')

function crearProbe() {
  return defineComponent({
    setup() {
      return { ...useEstadisticas() }
    },
    template: `
      <div>
        <span data-test="cargando">{{ loading }}</span>
        <span data-test="error">{{ error }}</span>
        <span data-test="rol">{{ generadoPara }}</span>
        <span data-test="sin-datos">{{ sinDatos }}</span>
        <button data-test="recargar" @click="cargar">Recargar</button>
      </div>
    `,
  })
}

describe('Test 59 — Estadísticas personalizadas por rol', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    setActivePinia(createPinia())
  })

  it('las reglas de fechas, formato y normalizador son puras', () => {
    expect(rangoPorDefecto(new Date(2026, 11, 3))).toEqual({
      desde: '2026-10-01',
      hasta: '2026-12-03',
    })
    expect(formatearValor(8450000, '$')).toBe('8.450.000 $')
    expect(formatearValor('no-numero')).toBe('0')
    expect(rangoInvalido('2026-11-10', '2026-11-01', '2026-12-03')).toBe(true)
    expect(rangoInvalido('2026-12-05', '2026-12-06', '2026-12-03')).toBe(true)
    expect(rangoInvalido('', '2026-11-01', '2026-12-03')).toBe(false)
    expect(rangoInvalido('', '', '2026-12-03')).toBe(false)
    expect(rangoInvalido('2026-10-01', '2026-12-03', '2026-12-03')).toBe(false)
    expect(esSerieBarras({ tipo: 'barras', datos: [{ etiqueta: 'A', valor: 1 }] })).toBe(true)
    expect(esSerieBarras({ tipo: 'barras', datos: [] })).toBe(false)
    expect(esSerieLinea({ tipo: 'linea', datos: [{ etiqueta: '2026-11-01', valor: 0 }] })).toBe(true)
    expect(maximoDe({ datos: [{ valor: 3 }, { valor: 9 }, { valor: 'x' }] })).toBe(9)

    expect(normalizarResumen(null)).toEqual({
      periodo: {},
      generado_para: '',
      filtros_disponibles: {
        empresas: [],
        bodegas: [],
        bodegueros: [],
        tipos: [],
        estados: [],
      },
      kpis: [],
      serie_temporal: [],
      desglose_principal: null,
      alertas_detalle: [],
      estados_facturas: { emitida: 0, pendiente: 0, firmada: 0, recibida: 0, rechazada: 0 },
      facturacion: null,
      gobernanza: null,
      plataforma: null,
      salud_ciclo: null,
      ranking_empresas: [],
      sucursales: [],
      ranking_bodegueros: [],
      resumen_bodegas: null,
      resumen_bodegueros: null,
      por_tipo: [],
      meta_turno: null,
      cola_operativa: null,
      incidencias_recientes: [],
      accion_requerida: null,
      resumen_personal: null,
      proveedores: [],
      ultimos_movimientos: [],
    })

    expect(CATALOGO_PERMISOS.some((permiso) => permiso.nombre === 'estadisticas_view')).toBe(true)
    expect(claveDelNombreBackend('estadisticas_view')).toBe('estadisticas:view')
    expect(tienePermiso([], 'bodeguero', 'estadisticas', 'view')).toBe(true)
    expect(tienePermiso([], 'cliente', 'estadisticas', 'view')).toBe(false)
    expect(menuItems.some((item) => item.module === 'estadisticas')).toBe(true)
    expect(visibleMenuFor('bodeguero', []).some((item) => item.module === 'estadisticas')).toBe(true)
  })

  it('el composable carga la ruta y maneja errores sin romper la vista', async () => {
    const codigo = leer('../src/modules/estadisticas/routes/estadisticasRoutes.js')
    expect(codigo).toContain("path: 'estadisticas'")
    expect(leer('../src/router/index.js')).toContain('estadisticasRoutes')

    localStorage.setItem('user', JSON.stringify({ rol: 'admin' }))
    const wrapper = mount(crearProbe())
    await flushPromises()

    expect(wrapper.find('[data-test="cargando"]').text()).toBe('false')
    expect(wrapper.find('[data-test="rol"]').text()).toBe('admin')
    expect(wrapper.find('[data-test="sin-datos"]').text()).toBe('false')

    const spy = vi
      .spyOn(estadisticasApi, 'getResumen')
      .mockRejectedValue(new Error('Sin acceso a estadísticas'))
    await wrapper.find('[data-test="recargar"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-test="error"]').text()).toBe('Sin acceso a estadísticas')
    expect(wrapper.find('[data-test="cargando"]').text()).toBe('false')
    spy.mockRestore()
  })

  it('no marca "sin datos" si el perfil trae cualquiera de sus bloques', async () => {
    localStorage.setItem('user', JSON.stringify({ rol: 'empresa' }))
    const spy = vi.spyOn(estadisticasApi, 'getResumen').mockResolvedValue({
      generado_para: 'empresa',
      filtros_disponibles: {},
      sucursales: [],
      ranking_bodegueros: [{ id: 1, nombre: 'Luis', completadas: 4, efectividad: 100 }],
      por_tipo: [],
    })

    const wrapper = mount(crearProbe())
    await flushPromises()

    expect(wrapper.find('[data-test="sin-datos"]').text()).toBe('false')
    spy.mockRestore()
  })

  it('marca "sin datos" solo cuando el perfil no trae ningún bloque', async () => {
    localStorage.setItem('user', JSON.stringify({ rol: 'empresa' }))
    const spy = vi.spyOn(estadisticasApi, 'getResumen').mockResolvedValue({
      generado_para: 'empresa',
      filtros_disponibles: {},
      sucursales: [],
      motivos_rechazo: [],
      ranking_bodegueros: [],
      resumen_bodegas: null,
      resumen_bodegueros: null,
      por_tipo: [],
    })

    const wrapper = mount(crearProbe())
    await flushPromises()

    expect(wrapper.find('[data-test="sin-datos"]').text()).toBe('true')
    spy.mockRestore()
  })

  it('el contrato real del backend (admin) pinta el panel sin el aviso de sin datos', async () => {
    localStorage.setItem('user', JSON.stringify({ rol: 'admin' }))
    const spy = vi.spyOn(estadisticasApi, 'getResumen').mockResolvedValue({
      generado_para: 'admin',
      periodo: { fecha_inicio: '2026-11-01', fecha_fin: '2026-11-30' },
      filtros_disponibles: {
        empresas: [{ id: 10, nombre: 'Bavaria' }],
        bodegas: [],
        bodegueros: [],
        tipos: [],
      },
      gobernanza: {
        empresas_activas: 1,
        empresas_pendientes: 0,
        clientes_globales: 1,
        volumen_facturas: 1,
      },
      salud_ciclo: { completadas_pct: 100, en_transito_pct: 0, rechazadas_pct: 0 },
      ranking_empresas: [
        { id: 10, razon_social: 'Bavaria', bodegas: 1, facturas: 1, efectividad: 100 },
      ],
      kpis: [],
      desglose_principal: null,
      serie_temporal: [],
      alertas_detalle: [],
      accion_requerida: null,
      cola_operativa: null,
      incidencias_recientes: null,
      meta_turno: null,
      motivos_rechazo: null,
      por_tipo: null,
      proveedores: null,
      ranking_bodegueros: null,
      resumen_personal: null,
      sucursales: null,
      ultimos_movimientos: null,
    })

    const wrapper = mount(EstadisticasView)
    await flushPromises()

    expect(wrapper.find('[data-test="sin-datos"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="dashboard-admin"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Bavaria')
    expect(wrapper.text()).toContain('Ranking de empresas')
    spy.mockRestore()
  })

  it('el modo demo devuelve contratos personalizados para cada uno de los 4 roles', async () => {    localStorage.setItem('user', JSON.stringify({ rol: 'admin' }))
    const admin = await getResumen({})
    expect(admin.generado_para).toBe('admin')
    expect(admin.gobernanza.empresas_activas).toBeGreaterThanOrEqual(0)
    expect(admin.salud_ciclo).toHaveProperty('completadas_pct')
    expect(admin.ranking_empresas.length).toBeGreaterThan(0)

    localStorage.setItem('user', JSON.stringify({ rol: 'empresa' }))
    const empresa = await getResumen({})
    expect(empresa.generado_para).toBe('empresa')
    expect(empresa.sucursales.length).toBeGreaterThan(0)
    expect(empresa.motivos_rechazo).toBeUndefined()
    expect(empresa.estados_facturas).toHaveProperty('pendiente')
    expect(empresa.ranking_bodegueros.length).toBeGreaterThan(0)
    expect(empresa.por_tipo.length).toBeGreaterThan(0)

    localStorage.setItem('user', JSON.stringify({ rol: 'bodeguero' }))
    const bodeguero = await getResumen({ fecha_inicio: '2026-11-01', fecha_fin: '2026-11-30' })
    expect(bodeguero.generado_para).toBe('bodeguero')
    expect(bodeguero.meta_turno).toHaveProperty('porcentaje')
    expect(bodeguero.cola_operativa).toHaveProperty('por_despachar')
    expect(bodeguero.incidencias_recientes.length).toBeGreaterThan(0)

    localStorage.setItem('user', JSON.stringify({ rol: 'cliente' }))
    const cliente = await getResumen({})
    expect(cliente.generado_para).toBe('cliente')
    expect(cliente.accion_requerida).toHaveProperty('pendientes_recibir_o_firmar')
    expect(cliente.resumen_personal).toHaveProperty('aceptadas')
    expect(cliente.proveedores.length).toBeGreaterThan(0)
    expect(cliente.ultimos_movimientos.length).toBeGreaterThan(0)
  })

  it('los roles personalizados ven el panel consolidado con textos neutrales', async () => {
    localStorage.setItem('user', JSON.stringify({ rol: 'auditor' }))
    const spy = vi.spyOn(estadisticasApi, 'getResumen').mockResolvedValue({
      generado_para: 'bodeguero',
      periodo: { fecha_inicio: '2026-11-01', fecha_fin: '2026-11-30' },
      filtros_disponibles: {},
      meta_turno: { completadas: 2, total_asignadas: 3, porcentaje: 66.7 },
      cola_operativa: { por_despachar: 1, esperando_firma: 0, rechazadas: 0 },
      incidencias_recientes: [],
    })
    setActivePinia(createPinia())

    const wrapper = mount(EstadisticasView)
    await flushPromises()

    // El backend manda el panel del bodeguero, pero el front no dice "tu bodega".
    expect(wrapper.find('[data-test="rol-badge"]').text()).toBe('Visión consolidada')
    expect(wrapper.find('[data-test="dashboard-bodeguero"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('sin una bodega asignada')
    spy.mockRestore()
  })

  it('cada rol monta su propio sub-dashboard exclusivo', async () => {
    const casos = [
      { rol: 'admin', selector: '[data-test="dashboard-admin"]', texto: 'Ranking de empresas' },
      { rol: 'empresa', selector: '[data-test="dashboard-empresa"]', texto: 'Rendimiento por bodega' },
      { rol: 'bodeguero', selector: '[data-test="dashboard-bodeguero"]', texto: 'Bandeja de Incidencias' },
      { rol: 'cliente', selector: '[data-test="dashboard-cliente"]', texto: 'Directorio de Empresas Proveedoras' },
    ]

    for (const caso of casos) {
      localStorage.setItem('user', JSON.stringify({ rol: caso.rol }))
      setActivePinia(createPinia())
      const wrapper = mount(EstadisticasView)
      await flushPromises()

      expect(wrapper.find(caso.selector).exists()).toBe(true)
      const tortaSelector =
        caso.rol === 'admin'
          ? '[data-test="torta-usuarios"]'
          : caso.rol === 'bodeguero' || caso.rol === 'empresa'
            ? '[data-test="torta-productos"]'
            : '[data-test="torta-estados"]'
      expect(wrapper.find(tortaSelector).exists()).toBe(true)
      expect(wrapper.text()).toContain(caso.texto)
      wrapper.unmount()
    }
  })

  it('admin, empresa y bodeguero muestran métricas y gráficas con Chart.js', async () => {
    const esperados = [
      { rol: 'admin', texto: 'Total de facturas registradas' },
      { rol: 'empresa', texto: 'Bodega destacada' },
      { rol: 'bodeguero', texto: 'Facturas completadas' },
    ]

    for (const caso of esperados) {
      localStorage.setItem('user', JSON.stringify({ rol: caso.rol }))
      setActivePinia(createPinia())
      const wrapper = mount(EstadisticasView)
      await flushPromises()

      expect(wrapper.find('[data-test="serie-actividad"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="serie-actividad"] .chartjs-stub--doughnut').exists()).toBe(true)
      if (caso.rol === 'empresa') {
        expect(wrapper.find('[data-test="torta-productos"] .chartjs-stub--bar').exists()).toBe(true)
        expect(wrapper.find('[data-test="filtro-bodeguero-wrap"]').exists()).toBe(false)
        expect(wrapper.text()).toContain('Ranking de bodegueros')
        expect(wrapper.find('[data-test="ranking-bodegueros"]').text()).toContain('$')
        const statsTexto = wrapper.find('[data-test="sucursal-stats"]').text()
        expect(statsTexto).toContain('Completadas:')
        expect(statsTexto).toContain('Pendientes:')
        expect(statsTexto).not.toContain('Rechazadas:')
        expect(wrapper.find('[data-test="empresa-bodegas-activas"]').text()).toContain('Activas:')
        expect(wrapper.find('[data-test="empresa-bodegueros-activos"]').text()).toContain('Activos:')
      } else {
        expect(wrapper.find('.chartjs-stub--doughnut').exists()).toBe(true)
      }
      expect(wrapper.text()).toContain(caso.texto)
      wrapper.unmount()
    }
  })

  it('GraficoActividadMensual renderiza la gráfica de dona mensual con Chart.js', () => {
    const wrapper = mount(GraficoActividadMensual, {
      props: {
        titulo: 'Ritmo de entregas',
        serie: [
          { fecha: '2026-11-01', completadas: 4, rechazadas: 1 },
          { fecha: '2026-11-02', completadas: 2, rechazadas: 0 },
        ],
      },
    })

    expect(wrapper.find('[data-test="serie-actividad"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Ritmo de entregas')
    expect(wrapper.text()).toContain('Nov 2026')
    const canvas = wrapper.find('.chartjs-stub--doughnut')
    expect(canvas.exists()).toBe(true)
    expect(canvas.attributes('data-labels')).toBe('["Completadas","Rechazadas"]')
  })

  it('GraficoActividadMensual no se dibuja sin datos y TarjetasIndicadores formatea valores', () => {
    const vacia = mount(GraficoActividadMensual, { props: { serie: [] } })
    expect(vacia.find('[data-test="serie-actividad"]').exists()).toBe(false)

    const kpis = mount(TarjetasIndicadores, {
      props: {
        kpis: [
          { clave: 'facturado', titulo: 'Facturado', valor: 2145000, formato: 'moneda' },
          { clave: 'rechazadas', titulo: 'Rechazadas', valor: 2, alerta: true },
        ],
      },
    })

    expect(kpis.text()).toContain('Facturado')
    expect(kpis.text()).toContain('2.145.000 $')
    expect(kpis.find('.kpi-chip--alerta').exists()).toBe(true)
  })

  it('bodeguero solo ve filtros de turno/tipo y empresa reconsulta al filtrar', async () => {
    localStorage.setItem('user', JSON.stringify({ rol: 'bodeguero' }))
    const wrapperBodeguero = mount(EstadisticasView)
    await flushPromises()

    expect(wrapperBodeguero.find('[data-test="filtro-empresa-wrap"]').exists()).toBe(false)
    expect(wrapperBodeguero.find('[data-test="filtro-bodega-wrap"]').exists()).toBe(false)
    expect(wrapperBodeguero.find('[data-test="filtro-tipo-wrap"]').exists()).toBe(false)
    expect(wrapperBodeguero.find('[data-test="rango-fechas"]').exists()).toBe(true)
    wrapperBodeguero.unmount()

    localStorage.setItem('user', JSON.stringify({ rol: 'empresa' }))
    setActivePinia(createPinia())
    const spy = vi.spyOn(estadisticasApi, 'getResumen')
    const wrapperEmpresa = mount(EstadisticasView)
    await flushPromises()

    await wrapperEmpresa.find('[data-test="filtro-bodega"]').setValue('1')
    await flushPromises()
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ bodega_id: 1 }))
    expect(wrapperEmpresa.findAll('.sucursal-card')).toHaveLength(1)
    expect(wrapperEmpresa.find('[data-test="torta-productos"] .chartjs-stub--bar').exists()).toBe(true)
    expect(wrapperEmpresa.find('[data-test="serie-actividad"] .chartjs-stub--doughnut').exists()).toBe(true)
    const totalAntes = wrapperEmpresa.find('.emp-card:last-child .num').text()
    await wrapperEmpresa.find('[data-test="filtro-bodega"]').setValue('2')
    await flushPromises()
    const totalDespues = wrapperEmpresa.find('.emp-card:last-child .num').text()
    expect(Number(totalDespues)).not.toBe(Number(totalAntes))

    await wrapperEmpresa.find('[data-test="limpiar-filtros"]').trigger('click')
    await flushPromises()
    expect(wrapperEmpresa.find('[data-test="limpiar-filtros"]').exists()).toBe(false)
    spy.mockRestore()
  })

  it('adapta respuestas del formato anterior del backend al sub-dashboard del rol', async () => {
    const spy = vi.spyOn(estadisticasApi, 'getResumen').mockResolvedValue({
      generado_para: 'admin',
      periodo: { fecha_inicio: '2026-11-01', fecha_fin: '2026-11-30' },
      filtros_disponibles: { empresas: [{ id: 10, nombre: 'Bavaria' }] },
      kpis: [
        { clave: 'empresas_activas', titulo: 'Empresas activas', valor: 1 },
        { clave: 'empresas_pendientes', titulo: 'Solicitudes pendientes', valor: 2 },
        { clave: 'clientes_globales', titulo: 'Clientes registrados', valor: 5 },
      ],
      desglose_principal: {
        titulo: 'Top Empresas',
        filas: [{ nombre: 'Bavaria', bodegas: 1, facturas: 4, efectividad: '100.0%' }],
      },
      series: [],
    })

    localStorage.setItem('user', JSON.stringify({ rol: 'admin' }))
    const wrapper = mount(EstadisticasView)
    await flushPromises()

    expect(wrapper.find('[data-test="dashboard-admin"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="banner-gobernanza"]').text()).toContain('2')
    expect(wrapper.text()).toContain('Bavaria')
    spy.mockRestore()

    expect(
      getErrorMessage({
        response: { data: { detail: 'hasta: debe ser igual o posterior a desde' } },
      }),
    ).toBe('hasta: debe ser igual o posterior a desde')
  })

  it('admin suma usuarios de todos los roles en plataforma.usuarios_total y filtra por empresa_id', async () => {
    localStorage.setItem('user', JSON.stringify({ rol: 'admin' }))
    const global = await getResumen({})
    const roles = global.plataforma.usuarios_por_rol
    const sumaRoles = (roles.admin ?? 0) + (roles.empresa ?? 0) + (roles.bodeguero ?? 0) + (roles.cliente ?? 0)
    expect(global.plataforma.usuarios_total).toBe(sumaRoles)
    expect(roles.bodeguero).toBeGreaterThan(0)
    expect(roles.empresa).toBeGreaterThan(0)

    const filtrada = await getResumen({ empresa_id: 1 })
    expect(filtrada.plataforma.usuarios_total).toBeLessThanOrEqual(global.plataforma.usuarios_total)
    expect(filtrada.plataforma.usuarios_por_rol.admin).toBe(0)
  })

  it('muestra 2 pestañas personalizadas para admin y empresa, y vista única para bodeguero y cliente', async () => {
    localStorage.setItem('user', JSON.stringify({ rol: 'admin' }))
    setActivePinia(createPinia())
    const wrapperAdmin = mount(EstadisticasView)
    await flushPromises()
    expect(wrapperAdmin.find('[data-test="tab-general"]').exists()).toBe(true)
    expect(wrapperAdmin.find('[data-test="tab-facturas"]').exists()).toBe(true)

    await wrapperAdmin.find('[data-test="tab-facturas"]').trigger('click')
    await flushPromises()
    expect(wrapperAdmin.find('[data-test="desglose-facturas"]').exists()).toBe(true)
    expect(wrapperAdmin.find('[data-test="panel-facturacion"]').exists()).toBe(true)
    expect(wrapperAdmin.text()).toContain('Facturación en la plataforma')
    expect(wrapperAdmin.text()).toContain('Facturas por empresa')
    wrapperAdmin.unmount()

    localStorage.setItem('user', JSON.stringify({ rol: 'empresa' }))
    setActivePinia(createPinia())
    const wrapperEmpresa = mount(EstadisticasView)
    await flushPromises()
    expect(wrapperEmpresa.find('[data-test="tab-general"]').exists()).toBe(true)
    expect(wrapperEmpresa.find('[data-test="tab-facturas"]').exists()).toBe(true)
    await wrapperEmpresa.find('[data-test="tab-facturas"]').trigger('click')
    await flushPromises()
    expect(wrapperEmpresa.text()).toContain('Facturación de tu empresa')
    expect(wrapperEmpresa.text()).toContain('Facturas por bodega')
    wrapperEmpresa.unmount()

    for (const rol of ['bodeguero', 'cliente']) {
      localStorage.setItem('user', JSON.stringify({ rol }))
      setActivePinia(createPinia())
      const wrapperRol = mount(EstadisticasView)
      await flushPromises()
      expect(wrapperRol.find('[data-test="tab-general"]').exists()).toBe(false)
      expect(wrapperRol.find('[data-test="tab-facturas"]').exists()).toBe(false)
      wrapperRol.unmount()
    }
  })

  it('notificarCambioPlataforma recarga automáticamente las estadísticas', async () => {
    localStorage.setItem('user', JSON.stringify({ rol: 'admin' }))
    const spy = vi.spyOn(estadisticasApi, 'getResumen')
    const wrapper = mount(crearProbe())
    await flushPromises()
    const llamadasIniciales = spy.mock.calls.length

    notificarCambioPlataforma()
    await flushPromises()
    expect(spy.mock.calls.length).toBeGreaterThan(llamadasIniciales)
    wrapper.unmount()
    spy.mockRestore()
  })

  it('el filtro de fecha envía fecha_inicio y fecha_fin y afecta los datos calculados', async () => {
    localStorage.setItem('user', JSON.stringify({ rol: 'empresa' }))
    const spy = vi.spyOn(estadisticasApi, 'getResumen')
    const wrapper = mount(EstadisticasView)
    await flushPromises()

    await wrapper.find('[data-test="filtro-desde"]').setValue('2026-11-01')
    await wrapper.find('[data-test="filtro-hasta"]').setValue('2026-11-10')
    await flushPromises()

    expect(spy).toHaveBeenLastCalledWith(
      expect.objectContaining({ fecha_inicio: '2026-11-01', fecha_fin: '2026-11-10' }),
    )
    const resumenSinDatos = await getResumen({ fecha_inicio: '2026-01-01', fecha_fin: '2026-01-02' })
    const resumenConDatos = await getResumen({ fecha_inicio: '2026-11-01', fecha_fin: '2026-11-30' })
    expect(resumenConDatos.estados_facturas.recibida).toBeGreaterThanOrEqual(
      resumenSinDatos.estados_facturas.recibida,
    )
    expect(leer('../src/modules/estadisticas/api/estadisticasApi.js')).toContain('creado_en')
    wrapper.unmount()
    spy.mockRestore()
  })

  it('refresca automáticamente las estadísticas cada 30s en tiempo real', async () => {
    vi.useFakeTimers()
    localStorage.setItem('user', JSON.stringify({ rol: 'admin' }))
    const spy = vi.spyOn(estadisticasApi, 'getResumen')
    const wrapper = mount(crearProbe())
    await flushPromises()
    const llamadasIniciales = spy.mock.calls.length

    await vi.advanceTimersByTimeAsync(30000)
    await flushPromises()
    expect(spy.mock.calls.length).toBeGreaterThan(llamadasIniciales)

    wrapper.unmount()
    spy.mockRestore()
    vi.useRealTimers()
  })

  it('el panel de cliente en Estadísticas usa solo sus estados (Pendiente, Completada, Rechazada)', async () => {
    localStorage.setItem('user', JSON.stringify({ rol: 'cliente' }))
    const wrapper = mount(EstadisticasView)
    await flushPromises()

    const torta = wrapper.find('[data-test="torta-estados"] .chartjs-stub--doughnut')
    expect(torta.exists()).toBe(true)
    const chartProps = wrapper.findComponent({ name: 'Doughnut' }).props('data')
    expect(chartProps.labels).toEqual(['Pendiente', 'Completada', 'Rechazada'])
    expect(wrapper.text()).not.toContain('firmada')
    expect(wrapper.text()).not.toContain('emitida')
    expect(wrapper.text()).toContain('90.0% conforme')
    expect(wrapper.text()).toContain('100.0% conforme')
    expect(wrapper.find('[data-test="prov-stats"]').text()).toContain('Completados:')
    expect(wrapper.find('[data-test="prov-stats"]').text()).toContain('Rechazados:')
    expect(wrapper.text()).not.toContain('Total pedidos:')

    await wrapper.find('[data-test="filtro-empresa"]').setValue('2')
    await flushPromises()
    expect(wrapper.findAll('.prov-card')).toHaveLength(1)
    expect(wrapper.find('.prov-card').text()).toContain('Comercializadora del Caribe S.A.S.')
    wrapper.unmount()
  })

  it('conserva todos los componentes modulares documentados', () => {
    for (const archivo of [
      '../src/modules/estadisticas/api/estadisticasApi.js',
      '../src/modules/estadisticas/utils/formatoEstadisticas.js',
      '../src/modules/estadisticas/composables/useEstadisticas.js',
      '../src/modules/estadisticas/components/EstadisticasFiltros.vue',
      '../src/modules/estadisticas/components/DashboardAdmin.vue',
      '../src/modules/estadisticas/components/DashboardEmpresa.vue',
      '../src/modules/estadisticas/components/DashboardBodeguero.vue',
      '../src/modules/estadisticas/components/DashboardCliente.vue',
      '../src/modules/estadisticas/views/EstadisticasView.vue',
    ]) {
      expect(leer(archivo).length).toBeGreaterThan(0)
    }
  })
})
