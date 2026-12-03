import { expect, test } from '@playwright/test'

test.describe('Vista móvil (Pixel 5)', () => {
  test('Móvil: menú hamburguesa, navegación, tabla y Mi perfil sin desbordamiento', async ({ page }) => {
    await page.goto('/login')
    await page.locator('[data-test="correo"]').fill('empresa@entrega.com')
    await page.locator('[data-test="clave"]').fill('Empresa123*')
    await page.locator('form.login-card button[type="submit"]').click()
    await expect(page).toHaveURL(/\/$/)

    // En móvil el botón hamburguesa abre el menú lateral
    await page.locator('[data-test="menu-toggle"]').click()
    await expect(page.locator('[data-test="sidebar"]')).toBeVisible()
    await page.locator('[data-test="sidebar"]').getByRole('link', { name: 'Facturas' }).click()
    await expect(page.getByRole('heading', { name: 'Facturas' })).toBeVisible()

    // Abrir Mi perfil desde el menú del avatar
    await page.locator('[data-test="avatar-trigger"]').click()
    await page.locator('[data-test="menu-mi-perfil"]').click()
    await expect(page.locator('[data-test="perfil-empresa"]')).toBeVisible()
    await expect(page.locator('[data-test="perfil-seguridad"]')).toBeVisible()

    // Verificar que el documento no se desborda horizontalmente
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow).toBeLessThanOrEqual(4)
  })
})
