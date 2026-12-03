import { expect, test } from '@playwright/test'

async function loginDesdeFormulario(page, correo, clave) {
  await page.locator('[data-test="correo"]').fill(correo)
  await page.locator('[data-test="clave"]').fill(clave)
  await page.locator('form.login-card button[type="submit"]').click()
  await expect(page).toHaveURL(/\/$/)
}

async function cerrarSesionSpa(page) {
  await page.locator('[data-test="avatar-trigger"]').click()
  await page.locator('[data-test="menu-cerrar-sesion"]').click()
  await expect(page).toHaveURL(/\/login/)
}

async function irAMenu(page, nombre) {
  await page.locator('.menu').getByRole('link', { name: nombre, exact: true }).click()
}

async function firmarCanvas(page) {
  const canvas = page.locator('canvas').first()
  const box = await canvas.boundingBox()
  if (box) {
    await page.mouse.move(box.x + 20, box.y + 20)
    await page.mouse.down()
    await page.mouse.move(box.x + 120, box.y + 60, { steps: 5 })
    await page.mouse.up()
  }
}

test.describe('Procesos E2E completos — Registro, CRUDs, Estados y Ciclo de Facturas', () => {
  test('Proceso 1: Registro completo de Cliente y de Empresa', async ({ page }) => {
    // 1. Registro como Cliente
    await page.goto('/register')
    await page.locator('[data-test="field-nombre"]').fill('Camila Torres')
    await page.locator('[data-test="field-numero_documento"]').fill('1098765432')
    await page.locator('[data-test="field-telefono"]').fill('3124567890')
    await page.locator('[data-test="field-correo"]').fill('camila.e2e@cliente.com')
    await page.locator('[data-test="field-contrasena"]').fill('ClaveE2E123*')
    await page.locator('[data-test="field-confirmar"]').fill('ClaveE2E123*')
    await page.locator('[data-test="registrar"]').click()
    await expect(page.locator('[data-test="registro-exito"]')).toBeVisible()

    // 2. Registro como Empresa
    await page.goto('/register')
    await page.locator('[data-test="tipo-empresa"]').click()
    await page.locator('[data-test="field-razon_social"]').fill('Comercializadora E2E S.A.S.')
    await page.locator('[data-test="field-nit"]').fill('901234567-8')
    await page.locator('[data-test="field-representante"]').fill('Mateo Silva')
    await page.locator('[data-test="field-correo"]').fill('contacto@e2e.com')
    await page.locator('[data-test="field-telefono"]').fill('3159876543')
    await page.locator('[data-test="field-direccion"]').fill('Av. Siempre Viva 123')
    await page.locator('[data-test="field-contrasena"]').fill('EmpresaE2E123*')
    await page.locator('[data-test="field-confirmar"]').fill('EmpresaE2E123*')
    await page.locator('[data-test="registrar"]').click()
    await expect(page.locator('[data-test="empresa-pendiente"]')).toBeVisible()
  })

  test('Proceso 2A: Creación, activación y desactivación de Usuarios y Roles', async ({ page }) => {
    test.setTimeout(60000)
    await page.goto('/login')
    await loginDesdeFormulario(page, 'admin@entrega.com', 'Admin123*')

    // --- 1. USUARIOS: crear, desactivar y activar ---
    await irAMenu(page, 'Usuarios')
    await expect(page.getByRole('heading', { name: 'Usuarios' })).toBeVisible()
    await page.locator('[data-test="create"]').click()
    await page.locator('[data-test="field-nombre"]').fill('Usuario E2E Prueba')
    await page.locator('[data-test="field-correo"]').fill('usuario.e2e@entrega.com')
    await page.locator('[data-test="field-contrasena"]').fill('ClaveE2E123*')
    await page.locator('[data-test="field-rol_id"]').selectOption({ index: 1 })
    await page.locator('[data-test="field-empresa_id"]').selectOption({ index: 1 })
    await page.locator('[data-test="field-numero_documento"]').fill('1020304055')
    await page.locator('[data-test="field-telefono"]').fill('3001112233')
    await page.locator('[data-test="field-direccion"]').fill('Calle 50 # 10-20')
    await page.locator('[data-test="field-ciudad"]').fill('Medellín')
    await page.locator('[data-test="submit"]').click()

    const filaUsuarioCreada = page.locator('tbody tr', { hasText: 'Usuario E2E Prueba' })
    await expect(filaUsuarioCreada).toBeVisible()

    const filaUsuario = page.locator('tbody tr', { hasText: 'Luis Gómez' }).first()
    await filaUsuario.locator('[data-test="edit"]').click()
    await page.locator('[data-test="modal-toggle-estado"]').click()
    await expect(filaUsuario).toContainText('Inactivo')
    await page.locator('[data-test="modal-toggle-estado"]').click()
    await expect(filaUsuario).toContainText('Activo')
    await page.locator('[data-test="close-x"]').click()

    // --- 2. ROLES: crear, desactivar y activar ---
    await irAMenu(page, 'Roles')
    await expect(page.getByRole('heading', { name: 'Roles' })).toBeVisible()
    await page.locator('[data-test="create"]').click()
    await page.locator('[data-test="field-nombre"]').fill('Supervisor E2E')
    await page.locator('[data-test="field-descripcion"]').fill('Rol de prueba E2E')
    await page.locator('[data-test="submit"]').click()

    const filaRolCreada = page.locator('tbody tr', { hasText: 'Supervisor E2E' })
    await expect(filaRolCreada).toBeVisible()

    const filaRol = page.locator('tbody tr', { hasText: 'bodeguero' }).first()
    await filaRol.locator('[data-test="edit"]').click()
    await page.locator('[data-test="modal-toggle-estado"]').click()
    await expect(filaRol).toContainText('Inactivo')
    await page.locator('[data-test="modal-toggle-estado"]').click()
    await expect(filaRol).toContainText('Activo')
    await page.locator('[data-test="close-x"]').click()
  })

  test('Proceso 2B: Creación, activación y desactivación de Bodegas y Empresas', async ({ page }) => {
    test.setTimeout(60000)
    await page.goto('/login')
    await loginDesdeFormulario(page, 'admin@entrega.com', 'Admin123*')

    // --- 1. BODEGAS: crear, desactivar y activar ---
    await irAMenu(page, 'Bodegas')
    await expect(page.getByRole('heading', { name: 'Bodegas' })).toBeVisible()
    await page.locator('[data-test="create"]').click()
    await page.locator('[data-test="field-empresa_id"]').selectOption({ index: 1 })
    await page.locator('[data-test="field-nombre"]').fill('Bodega E2E Norte')
    await page.locator('[data-test="field-codigo"]').fill('BOD-E2E')
    await page.locator('[data-test="field-direccion"]').fill('Zona Franca Bodega 9')
    await page.locator('[data-test="field-ciudad"]').fill('Cali')
    await page.locator('[data-test="field-departamento"]').fill('Valle del Cauca')
    await page.locator('[data-test="field-telefono"]').fill('3105556677')
    await page.locator('[data-test="field-correo"]').fill('bodega.e2e@entrega.com')
    await page.locator('[data-test="submit"]').click()

    const filaBodegaCreada = page.locator('tbody tr', { hasText: 'Bodega E2E Norte' })
    await expect(filaBodegaCreada).toBeVisible()

    const filaBodega = page.locator('tbody tr', { hasText: 'Bodega Central' }).first()
    await filaBodega.locator('[data-test="edit"]').click()
    await page.locator('[data-test="modal-toggle-estado"]').click()
    await expect(filaBodega).toContainText('Inactiva')
    await page.locator('[data-test="modal-toggle-estado"]').click()
    await expect(filaBodega).toContainText('Activa')
    await page.locator('[data-test="close-x"]').click()

    // --- 2. EMPRESAS: crear, suspender y reactivar ---
    await irAMenu(page, 'Empresas')
    await expect(page.getByRole('heading', { name: 'Empresas' })).toBeVisible()
    await page.locator('[data-test="create"]').click()
    await page.locator('[data-test="empresa-field-razon_social"]').fill('Logística E2E S.A.S.')
    await page.locator('[data-test="empresa-field-nit"]').fill('900888777-1')
    await page.locator('[data-test="empresa-field-representante"]').fill('Sofía Pardo')
    await page.locator('[data-test="empresa-field-correo"]').fill('logistica@e2e.com')
    await page.locator('[data-test="empresa-field-telefono"]').fill('3184445566')
    await page.locator('[data-test="empresa-field-direccion"]').fill('Calle 80 # 12-34')
    await page.locator('[data-test="empresa-field-contrasena"]').fill('Logistica123*')
    await page.locator('[data-test="empresa-field-confirmar"]').fill('Logistica123*')
    await page.locator('[data-test="empresa-crear-submit"]').click()

    const filaEmpresa = page.locator('tbody tr', { hasText: 'Logística E2E S.A.S.' })
    await expect(filaEmpresa).toBeVisible()

    const filaActiva = page.locator('tbody tr', { hasText: 'Distribuidora Andina' }).first()
    await filaActiva.locator('[data-test="ver-detalle"]').click()
    await page.locator('[data-test="detalle-suspender"]').click()
    await expect(filaActiva).toContainText(/suspendida/i)

    await page.locator('[data-test="detalle-reactivar"]').click()
    await expect(filaActiva).toContainText(/activa/i)
    await page.keyboard.press('Escape')
  })

  test('Proceso 3: Ciclo completo de Facturas pasando por todos los estados y usuarios', async ({ page }) => {
    test.setTimeout(90000)
    // 1. EMPRESA crea y emite la factura (estado: emitida)
    await page.goto('/login')
    await loginDesdeFormulario(page, 'empresa@entrega.com', 'Empresa123*')
    await irAMenu(page, 'Facturas')
    await expect(page.getByRole('heading', { name: 'Facturas' })).toBeVisible()

    await page.locator('[data-test="create"]').click()
    await page.locator('[data-test="field-cliente_id"]').fill('Juan')
    await page.locator('[data-test="cliente-opcion-0"]').click()
    await page.locator('[data-test="field-bodega_id"]').selectOption({ index: 1 })
    await page.locator('[data-test="field-forma_pago"]').selectOption({ index: 1 })
    await page.locator('[data-test="field-medio_pago"]').selectOption({ index: 1 })
    await page.locator('[data-test="linea-tipo_id-0"]').click()
    await page.locator('[data-test="linea-tipo_id-0-opcion"]').first().click()
    await page.locator('[data-test="linea-unidad_medida-0"]').fill('UND')
    await page.locator('[data-test="linea-cantidad-0"]').fill('3')
    await page.locator('[data-test="linea-precio_unitario-0"]').fill('12000')
    await page.locator('[data-test="linea-descuento_porcentaje-0"]').fill('0')
    await page.locator('[data-test="linea-iva_porcentaje-0"]').selectOption({ index: 1 })
    await page.locator('[data-test="field-observaciones"]').fill('Pedido flujo completo E2E')
    await page.locator('[data-test="submit"]').click()

    // La factura emitida aparece primera en la tabla
    const primeraFila = page.locator('tbody tr').first()
    await expect(primeraFila).toContainText(/emitida/i)
    const numeroFactura = (await primeraFila.locator('td').first().innerText()).trim()

    // 2. BODEGUERO entrega la factura (emitida -> entregada)
    await cerrarSesionSpa(page)
    await loginDesdeFormulario(page, 'luis@entrega.com', 'Bodega123*')
    await irAMenu(page, 'Facturas')

    const filaBodeguero = page.locator('tbody tr', { hasText: numeroFactura }).first()
    await expect(filaBodeguero).toContainText(/emitida/i)
    await filaBodeguero.locator('[data-test="ver"]').click()
    await page.locator('[data-test="detail-entregar"]').click()
    await expect(filaBodeguero).toContainText(/entregada/i)

    // 3. CLIENTE acepta y firma la factura (entregada -> firmada)
    await cerrarSesionSpa(page)
    await loginDesdeFormulario(page, 'juan@cliente.com', 'Cliente123*')
    await irAMenu(page, 'Facturas')

    const filaCliente = page.locator('tbody tr', { hasText: numeroFactura }).first()
    await expect(filaCliente).toContainText(/entregada/i)
    await filaCliente.locator('[data-test="ver"]').click()
    await page.locator('[data-test="detail-aceptar"]').click()
    await firmarCanvas(page)
    await page.locator('[data-test="firma-confirm"]').click()
    await expect(filaCliente).toContainText(/firmada/i)

    // 4. BODEGUERO confirma la recepción final (firmada -> recibida)
    await cerrarSesionSpa(page)
    await loginDesdeFormulario(page, 'luis@entrega.com', 'Bodega123*')
    await irAMenu(page, 'Facturas')

    await expect(filaBodeguero).toContainText(/firmada/i)
    await filaBodeguero.locator('[data-test="ver"]').click()
    await page.locator('[data-test="detail-recibir"]').click()
    await expect(filaBodeguero).toContainText(/recibida/i)
  })

  test('Proceso 3B: Creación, entrega y rechazo de factura por Cliente', async ({ page }) => {
    test.setTimeout(60000)
    await page.goto('/login')
    await loginDesdeFormulario(page, 'empresa@entrega.com', 'Empresa123*')
    await irAMenu(page, 'Facturas')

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
    await page.locator('[data-test="linea-precio_unitario-0"]').fill('5000')
    await page.locator('[data-test="linea-descuento_porcentaje-0"]').fill('0')
    await page.locator('[data-test="linea-iva_porcentaje-0"]').selectOption({ index: 1 })
    await page.locator('[data-test="submit"]').click()

    await expect(page.locator('tbody tr').first()).toContainText(/emitida/i)

    await cerrarSesionSpa(page)
    await loginDesdeFormulario(page, 'luis@entrega.com', 'Bodega123*')
    await irAMenu(page, 'Facturas')
    const filaRechazoBod = page.locator('tbody tr').first()
    await filaRechazoBod.locator('[data-test="ver"]').click()
    await page.locator('[data-test="detail-entregar"]').click()
    await expect(filaRechazoBod).toContainText(/entregada/i)

    await cerrarSesionSpa(page)
    await loginDesdeFormulario(page, 'juan@cliente.com', 'Cliente123*')
    await irAMenu(page, 'Facturas')
    const filaRechazoCli = page.locator('tbody tr').first()
    await filaRechazoCli.locator('[data-test="ver"]').click()
    await page.locator('[data-test="detail-rechazar"]').click()
    await page.locator('[data-test="motivo"]').fill('Producto averiado en prueba E2E')
    await page.locator('[data-test="rechazo-confirm"]').click()
    await expect(filaRechazoCli).toContainText(/rechazada/i)
  })
})
