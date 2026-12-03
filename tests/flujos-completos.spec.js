import { expect, test } from '@playwright/test'

async function iniciarSesion(page, correo, clave) {
  await page.goto('/login')
  await page.locator('[data-test="correo"]').fill(correo)
  await page.locator('[data-test="clave"]').fill(clave)
  await page.locator('form.login-card button[type="submit"]').click()
  await expect(page).toHaveURL(/\/$/)
}

async function cerrarSesion(page) {
  await page.locator('[data-test="avatar-trigger"]').click()
  await page.locator('[data-test="menu-cerrar-sesion"]').click()
  await expect(page).toHaveURL(/\/login/)
}

test.describe('Suite E2E — Toda la aplicación y flujos por rol', () => {
  test('Flujo 1: redirección sin sesión, validaciones en Login y formulario de Registro', async ({ page }) => {
    await page.goto('/facturas')
    await expect(page).toHaveURL(/\/login/)

    await page.locator('[data-test="correo"]').fill('invalido')
    await page.locator('[data-test="clave"]').fill('123')
    await page.locator('[data-test="clave"]').blur()
    await expect(page.locator('#error-contrasena')).toBeVisible()

    await page.getByRole('link', { name: /regístrate|crear cuenta/i }).click()
    await expect(page).toHaveURL(/\/register/)

    // Cliente por defecto
    await expect(page.locator('[data-test="field-numero_documento"]')).toBeVisible()
    await expect(page.locator('[data-test="field-nit"]')).toHaveCount(0)

    // Cambiar a Empresa
    await page.locator('[data-test="tipo-empresa"]').click()
    await expect(page.locator('[data-test="field-razon_social"]')).toBeVisible()
    await expect(page.locator('[data-test="field-nit"]')).toBeVisible()
    await expect(page.locator('[data-test="field-representante"]')).toBeVisible()
  })

  test('Flujo 2: Administrador — menú, catálogos CRUD, empresas, permisos y sin cambios al editar', async ({ page }) => {
    await iniciarSesion(page, 'admin@entrega.com', 'Admin123*')

    // Menú lateral completo del admin (sin "Mi empresa")
    const menuText = await page.locator('.menu').innerText()
    for (const opcion of ['Inicio', 'Tipos', 'Bodegas', 'Usuarios', 'Empresas', 'Permisos', 'Roles', 'Facturas', 'Estadísticas']) {
      expect(menuText).toContain(opcion)
    }
    expect(menuText).not.toContain('Mi empresa')

    // 1. Tipos: crear y editar
    await page.goto('/tipos')
    await expect(page.getByRole('heading', { name: 'Tipos de producto' })).toBeVisible()
    await page.locator('[data-test="create"]').click()
    await page.locator('[data-test="field-nombre"]').fill('Lácteos E2E')
    await page.locator('[data-test="submit"]').click()
    await expect(page.getByRole('cell', { name: 'Lácteos E2E' })).toBeVisible()

    // 2. Bodegas: campos visibles (sin recibe_*) y botón deshabilitado sin cambios al editar
    await page.goto('/bodegas')
    await expect(page.getByRole('heading', { name: 'Bodegas' })).toBeVisible()
    await page.locator('[data-test="create"]').click()
    await expect(page.locator('[data-test="field-bodeguero_id"]')).toBeVisible()
    await expect(page.locator('[data-test="field-recibe_nombre"]')).toHaveCount(0)
    await page.locator('[data-test="close-x"]').click()

    await page.locator('[data-test="edit"]').first().click()
    await expect(page.locator('[data-test="submit"]')).toBeDisabled()
    await page.locator('[data-test="close-x"]').click()

    // 3. Usuarios y Roles
    await page.goto('/usuarios')
    await expect(page.getByRole('heading', { name: 'Usuarios' })).toBeVisible()
    await page.goto('/roles')
    await expect(page.getByRole('heading', { name: 'Roles' })).toBeVisible()

    // 4. Empresas: filtro desplegable por estado y detalle
    await page.goto('/empresas')
    await expect(page.getByRole('heading', { name: 'Empresas' })).toBeVisible()
    await page.locator('[data-test="estado-filter"]').selectOption('pendiente')
    await page.locator('[data-test="limpiar-filtros"]').click()
    await page.locator('[data-test="ver-detalle"]').first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')

    // 5. Permisos: sin badge "Solo administrador" y carga de matriz
    await page.goto('/permisos')
    await expect(page.getByRole('heading', { name: 'Permisos por usuario' })).toBeVisible()
    await expect(page.locator('.hero__badge')).toHaveCount(0)
  })

  test('Flujo 3: Facturas (crear, detalle, PDF) y Estadísticas (rango compacto y filtros)', async ({ page }) => {
    await iniciarSesion(page, 'admin@entrega.com', 'Admin123*')

    // Facturas
    await page.goto('/facturas')
    await expect(page.getByRole('heading', { name: 'Facturas' })).toBeVisible()

    await page.locator('[data-test="ver"]').first().click()
    await expect(page.locator('[data-test="detail-estado"]')).toBeVisible()
    await page.locator('[data-test="detail-close"]').click()

    await page.locator('[data-test="create"]').click()
    await expect(page.locator('[data-test="factura-preview-totales"]')).toBeVisible()
    await page.locator('[data-test="close-x"]').click()

    // Estadísticas: input compacto de fechas con popover Desde / Hasta
    await page.goto('/estadisticas')
    await expect(page.getByRole('heading', { name: /estadísticas/i })).toBeVisible()
    await expect(page.locator('.presets')).toHaveCount(0)

    await page.locator('[data-test="rango-fechas-input"]').click()
    await expect(page.locator('[data-test="rango-popover"]')).toBeVisible()
    await expect(page.locator('[data-test="filtro-desde"]')).toBeVisible()
    await expect(page.locator('[data-test="filtro-hasta"]')).toBeVisible()
    await page.getByRole('button', { name: 'Listo' }).click()
    await expect(page.locator('[data-test="rango-popover"]')).toBeHidden()
  })

  test('Flujo 4: Roles Empresa, Bodeguero y Cliente — Mi perfil unificado y permisos de ruta', async ({ page }) => {
    // 1. Empresa: Mi perfil con 2 tarjetas (Datos de mi empresa + Seguridad), sin /mi-empresa
    await iniciarSesion(page, 'empresa@entrega.com', 'Empresa123*')

    await page.locator('[data-test="avatar-trigger"]').click()
    await expect(page.locator('[data-test="menu-mi-empresa"]')).toHaveCount(0)
    await page.locator('[data-test="menu-mi-perfil"]').click()
    await expect(page).toHaveURL(/\/perfil/)

    await expect(page.locator('[data-test="perfil-datos"]')).toHaveCount(0)
    await expect(page.locator('[data-test="perfil-empresa"]')).toBeVisible()
    await expect(page.locator('[data-test="perfil-seguridad"]')).toBeVisible()
    await expect(page.locator('[data-test="btn-guardar-empresa"]')).toBeDisabled()

    await page.goto('/mi-empresa')
    await expect(page.getByRole('heading', { name: /página no encontrada/i })).toBeVisible()
    await page.goto('/')

    await cerrarSesion(page)

    // 2. Bodeguero
    await iniciarSesion(page, 'luis@entrega.com', 'Bodega123*')
    await page.goto('/perfil')
    await expect(page.locator('[data-test="perfil-datos"]')).toBeVisible()
    await expect(page.locator('[data-test="perfil-seguridad"]')).toBeVisible()
    await page.goto('/usuarios')
    await expect(page).toHaveURL(/\/$/)

    await cerrarSesion(page)

    // 3. Cliente
    await iniciarSesion(page, 'juan@cliente.com', 'Cliente123*')
    await page.goto('/bodegas')
    await expect(page).toHaveURL(/\/$/)
    await page.goto('/facturas')
    await expect(page.getByRole('heading', { name: 'Facturas' })).toBeVisible()
  })
})
