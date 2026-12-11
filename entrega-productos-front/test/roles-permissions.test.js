import { describe, expect, it } from 'vitest'
import { hasPermission } from '../src/shared/config/reglasPermisos'
import { menuItems, visibleMenuFor } from '../src/shared/config/menuNavegacion'

const labels = (role) => visibleMenuFor(role).map((item) => item.label)

describe('Test 16 — Permisos y menú definitivos del líder', () => {
  it('admin gestiona catálogos/usuarios y solo consulta facturas', () => {
    expect(hasPermission('admin', 'tipos', 'delete')).toBe(true)
    expect(hasPermission('admin', 'usuarios', 'edit')).toBe(true)
    expect(hasPermission('admin', 'facturas', 'view')).toBe(true)
    expect(hasPermission('admin', 'facturas', 'pdf')).toBe(true)
    expect(hasPermission('admin', 'facturas', 'create')).toBe(false)
    expect(hasPermission('admin', 'facturas', 'entregar')).toBe(false)
  })

  it('bodeguero gestiona Tipos y Facturas, sin Bodegas ni Usuarios', () => {
    expect(hasPermission('bodeguero', 'tipos', 'view')).toBe(true)
    expect(hasPermission('bodeguero', 'tipos', 'create')).toBe(true)
    expect(hasPermission('bodeguero', 'tipos', 'edit')).toBe(true)
    expect(hasPermission('bodeguero', 'tipos', 'delete')).toBe(true)
    expect(hasPermission('bodeguero', 'bodegas', 'view')).toBe(false)
    expect(hasPermission('bodeguero', 'bodegas', 'create')).toBe(false)
    expect(hasPermission('bodeguero', 'bodegas', 'edit')).toBe(false)
    expect(hasPermission('bodeguero', 'bodegas', 'delete')).toBe(false)
    expect(hasPermission('bodeguero', 'usuarios', 'view')).toBe(false)
    expect(hasPermission('bodeguero', 'roles', 'view')).toBe(false)
  })

  it('bodeguero puede gestionar facturas y aceptar o rechazar traslados', () => {
    expect(hasPermission('bodeguero', 'facturas', 'create')).toBe(true)
    expect(hasPermission('bodeguero', 'facturas', 'entregar')).toBe(false)
    expect(hasPermission('bodeguero', 'facturas', 'recibir')).toBe(true)
    expect(hasPermission('bodeguero', 'facturas', 'aceptar')).toBe(true)
    expect(hasPermission('bodeguero', 'facturas', 'rechazar')).toBe(true)
  })

  it('cliente ya no tiene permisos operativos en facturas ni estadísticas', () => {
    expect(labels('cliente')).toEqual(['Inicio'])
    expect(hasPermission('cliente', 'facturas', 'view')).toBe(false)
    expect(hasPermission('cliente', 'facturas', 'aceptar')).toBe(false)
    expect(hasPermission('cliente', 'facturas', 'create')).toBe(false)
    expect(hasPermission('cliente', 'tipos', 'view')).toBe(false)
  })

  it('el menú ya no incluye Órdenes', () => {
    expect(menuItems.map((item) => item.label)).not.toContain('Órdenes')
    expect(menuItems.map((item) => item.to)).toContain('/facturas')
    expect(labels('bodeguero')).not.toContain('Usuarios')
  })
})
