import { expect, test } from '@playwright/test'

async function iniciarSesion(page, correo, clave) {
  await page.goto('/login')
  await page.locator('[data-test="correo"]').fill(correo)
  await page.locator('[data-test="clave"]').fill(clave)
  await page.locator('form.login-card button[type="submit"]').click()
  await expect(page).toHaveURL(/\/$/)
}

async function irAMenu(page, nombre) {
  await page.locator('.menu').getByRole('link', { name: nombre, exact: true }).click()
}

test.describe('Flujos avanzados E2E — Permisos, Rechazo/Cascada, Edición/Eliminación, Perfil y Búsqueda', () => {
  test('Avanzado 1: Asignación de permisos a un usuario en /permisos', async ({ page }) => {
    await iniciarSesion(page, 'admin@entrega.com', 'Admin123*')
    await irAMenu(page, 'Permisos')
    await expect(page.getByRole('heading', { name: 'Permisos por usuario' })).toBeVisible()

    await page.locator('[data-test="user-search"]').fill('Luis')
    await page.locator('[data-test="usuario-2"]').click()
    await expect(page.locator('[data-test="assignment-affected"]')).toContainText('Luis Gómez')
    await expect(page.locator('[data-test="matriz-permisos"]')).toBeVisible()
    await expect(page.locator('[data-test="modulo-facturas"]')).toBeVisible()
    await expect(page.locator('[data-test="modulo-bodegas"]')).toBeVisible()
    await page.getByRole('button', { name: 'Cambiar usuario' }).click()
    await expect(page.locator('[data-test="user-search"]')).toBeVisible()
  })

  test('Avanzado 2: Rechazo de empresa con motivo, edición y regla en cascada al suspender', async ({ page }) => {
    await iniciarSesion(page, 'admin@entrega.com', 'Admin123*')
    await irAMenu(page, 'Empresas')

    // 1. Rechazar una empresa pendiente con motivo
    const filaCaribe = page.locator('tbody tr', { hasText: 'Comercializadora del Caribe' }).first()
    await filaCaribe.locator('[data-test="ver-detalle"]').click()
    await page.locator('[data-test="detalle-rechazar"]').click()
    await page.locator('[data-test="motivo-rechazo"]').fill('Documentación tributaria incompleta')
    await page.locator('[data-test="rechazo-confirm"]').click()
    await expect(filaCaribe).toContainText(/rechazada/i)

    // 2. Verificar que en Bodegas no permite activar una bodega cuya empresa fue rechazada/suspendida
    await irAMenu(page, 'Bodegas')
    const filaBodega = page.locator('tbody tr', { hasText: 'Bodega Norte' }).first()
    await expect(filaBodega).toContainText('Inactiva')
    await filaBodega.locator('[data-test="edit"]').click()
    await expect(page.locator('[data-test="modal-toggle-estado"]')).toBeDisabled()
    await page.locator('[data-test="close-x"]').click()
  })

  test('Avanzado 3: Edición de factura emitida (nueva línea) y eliminación con confirmación', async ({ page }) => {
    await iniciarSesion(page, 'empresa@entrega.com', 'Empresa123*')
    await irAMenu(page, 'Facturas')

    // Crear factura emitida completa para editarla después
    await page.locator('[data-test="create"]').click()
    await page.locator('[data-test="field-cliente_id"]').fill('Juan')
    await page.locator('[data-test="cliente-opcion-0"]').click()
    await page.locator('[data-test="field-bodega_id"]').selectOption({ index: 1 })
    await page.locator('[data-test="field-forma_pago"]').selectOption({ index: 1 })
    await page.locator('[data-test="field-medio_pago"]').selectOption({ index: 1 })
    await page.locator('[data-test="linea-tipo_id-0"]').click()
    await page.locator('[data-test="linea-tipo_id-0-opcion"]').first().click()
    await page.locator('[data-test="linea-unidad_medida-0"]').fill('UND')
    await page.locator('[data-test="linea-cantidad-0"]').fill('1')
    await page.locator('[data-test="linea-precio_unitario-0"]').fill('10000')
    await page.locator('[data-test="linea-descuento_porcentaje-0"]').fill('0')
    await page.locator('[data-test="linea-iva_porcentaje-0"]').selectOption({ index: 1 })
    await page.locator('[data-test="submit"]').click()
    await expect(page.locator('tbody tr').first()).toContainText(/emitida/i)

    // Editar esa factura emitida y agregar segunda línea
    await page.locator('tbody tr').first().locator('[data-test="ver"]').click()
    await page.locator('[data-test="detail-editar"]').click()

    await page.locator('[data-test="linea-tipo_id-0"]').click()
    await page.locator('[data-test="linea-tipo_id-0-opcion"]').first().click()
    await page.locator('[data-test="linea-unidad_medida-0"]').fill('UND')
    await page.locator('[data-test="field-forma_pago"]').selectOption({ index: 1 })
    await page.locator('[data-test="field-medio_pago"]').selectOption({ index: 1 })
    await page.locator('[data-test="add-linea"]').click()
    await page.locator('[data-test="linea-tipo_id-1"]').click()
    await page.locator('[data-test="linea-tipo_id-1-opcion"]').first().click()
    await page.locator('[data-test="linea-unidad_medida-1"]').fill('UND')
    await page.locator('[data-test="linea-cantidad-1"]').fill('2')
    await page.locator('[data-test="linea-precio_unitario-1"]').fill('4000')
    await page.locator('[data-test="linea-descuento_porcentaje-1"]').fill('0')
    await page.locator('[data-test="linea-iva_porcentaje-1"]').selectOption({ index: 1 })
    await page.locator('[data-test="submit"]').click()
    await expect(page.locator('.alert')).toBeVisible()

    // Eliminar una factura emitida pasando por ConfirmDelete
    await page.locator('tbody tr', { hasText: /emitida/i }).first().locator('[data-test="ver"]').click()
    await page.locator('[data-test="detail-eliminar"]').click()
    await page.locator('[data-test="confirm"]').click()
    await expect(page.locator('.alert')).toContainText(/eliminada/i)

    // Eliminar un tipo de producto pasando por cancelar y luego confirmar
    await irAMenu(page, 'Tipos')
    await page.locator('[data-test="edit"]').first().click()
    await page.locator('[data-test="modal-delete"]').click()
    await page.locator('[data-test="confirm-delete"] [data-test="cancel"]').click()
    await page.locator('[data-test="modal-delete"]').click()
    await page.locator('[data-test="confirm"]').click()
    await expect(page.locator('.alert')).toBeVisible()
  })

  test('Avanzado 4: Mi perfil completo (editar datos de empresa y cambiar contraseña)', async ({ page }) => {
    await iniciarSesion(page, 'empresa@entrega.com', 'Empresa123*')
    await page.locator('[data-test="avatar-trigger"]').click()
    await page.locator('[data-test="menu-mi-perfil"]').click()
    await expect(page).toHaveURL(/\/perfil/)
    await expect(page.locator('[data-test="empresa-representante"]')).toHaveValue('Ana Torres')

    // Editar datos de empresa (completar campos requeridos)
    await page.locator('[data-test="empresa-representante"]').fill('Carolina Méndez')
    await page.locator('[data-test="empresa-correo"]').fill('contacto@andina.com')
    await page.locator('[data-test="empresa-telefono"]').fill('3001234567')
    await page.locator('[data-test="empresa-direccion"]').fill('Calle 10 # 20-30')
    await expect(page.locator('[data-test="btn-guardar-empresa"]')).toBeEnabled()
    await page.locator('[data-test="btn-guardar-empresa"]').click()
    await expect(page.locator('.alert')).toContainText(/actualizados/i)

    // Cambio de contraseña: error si no coinciden y éxito cuando coinciden
    await page.locator('[data-test="pass-actual"]').fill('Empresa123*')
    await page.locator('[data-test="pass-nueva"]').fill('NuevaClave99*')
    await page.locator('[data-test="pass-confirmar"]').fill('OtraClave99*')
    await expect(page.locator('[data-test="error-pass-confirmar"]')).toBeVisible()
    await expect(page.locator('[data-test="btn-guardar-pass"]')).toBeDisabled()

    await page.locator('[data-test="pass-confirmar"]').fill('NuevaClave99*')
    await expect(page.locator('[data-test="btn-guardar-pass"]')).toBeEnabled()
    await page.locator('[data-test="btn-guardar-pass"]').click()
    await expect(page.locator('.alert')).toContainText(/Contraseña actualizada/i)
  })

  test('Avanzado 5: Búsqueda por texto y limpieza de filtros en Facturas y Usuarios', async ({ page }) => {
    await iniciarSesion(page, 'admin@entrega.com', 'Admin123*')

    await irAMenu(page, 'Facturas')
    await page.locator('[data-test="search"]').fill('FE-0001')
    await expect(page.locator('tbody tr').first()).toContainText('FE-0001')
    await page.getByRole('button', { name: 'Limpiar búsqueda' }).click()

    await irAMenu(page, 'Usuarios')
    await expect(page.locator('tbody tr', { hasText: 'Luis Gómez' })).toBeVisible()
    await page.locator('[data-test="search"]').fill('Luis')
    await expect(page.locator('tbody tr', { hasText: 'Ana Pérez' })).toHaveCount(0)
    await expect(page.locator('tbody tr').first()).toContainText('Luis Gómez')
    await page.getByRole('button', { name: 'Limpiar búsqueda' }).click()
  })
})
