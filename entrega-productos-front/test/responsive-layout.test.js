import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

/** jsdom no calcula media queries: verificamos que las reglas estén en el fuente. */
function leer(ruta) {
  return readFileSync(new URL(ruta, import.meta.url), 'utf8')
}

describe('Test 50 — Reglas responsive para distintos dispositivos', () => {
  it('la página declara el viewport y el color de tema para móviles', () => {
    const html = leer('../index.html')

    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1.0">')
    expect(html).toContain('<meta name="theme-color" content="#111827">')
  })

  it('el menú se vuelve un drawer lateral en tablet y celular', () => {
    const layout = leer('../src/modules/layout/layouts/LayoutBase.vue')
    const sidebar = leer('../src/modules/layout/components/MenuLateral.vue')

    expect(layout).toContain('@media (max-width: 1024px)')
    expect(layout).toContain('grid-template-columns: 1fr')
    expect(layout).not.toContain('overflow-x: auto')
    expect(sidebar).toContain('@media (max-width: 1024px)')
    expect(sidebar).toContain('transform: translateX(-100%)')
    expect(sidebar).toContain('.sidebar--abierto')
  })

  it('el buscador de tablas cabe en celulares chicos', () => {
    const css = leer('../src/shared/ui/TablaDatos.vue')

    expect(css).toContain('@media (max-width: 480px)')
    expect(css).toMatch(/\.data-table__search input\s*\{[^}]*min-width:\s*0/s)
  })

  it('el login reduce su tarjeta en celulares chicos', () => {
    const css = leer('../src/modules/autenticacion/components/FormularioInicioSesion.vue')

    expect(css).toContain('@media (max-width: 480px)')
    expect(css).toMatch(/\.login-card\s*\{[^}]*padding:\s*22px 18px/s)
  })

  it('la alerta de facturas deja de flotar en tablet', () => {
    const css = leer('../src/modules/facturas/views/FacturasView.vue')

    expect(css).toMatch(/@media \(max-width: 768px\)[\s\S]*\.alert-flotante[\s\S]*position:\s*static/)
  })

  it('el formulario de factura pasa a una columna en celulares', () => {
    expect(leer('../src/modules/facturas/components/FacturaForm.vue')).toContain('@media (max-width: 700px)')
  })

  it('el filtro de estado no queda pegado a la tabla de facturas', () => {
    const css = leer('../src/modules/facturas/views/FacturasView.vue')

    expect(css).toMatch(/\.facturas-page__bloque\s*\{[^}]*gap:\s*16px/s)
    expect(css).not.toContain('<IonCard')
  })

  it('la fuente de Ionic coincide con la del resto de los menús', () => {
    expect(leer('../src/shared/assets/main.css')).toContain('--ion-font-family: system-ui')
  })
})
