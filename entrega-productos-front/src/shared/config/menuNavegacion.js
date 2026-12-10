import {
  Building2,
  ChartColumn,
  Home,
  KeyRound,
  ReceiptText,
  ShieldCheck,
  Tags,
  Users,
  Warehouse,
} from '@lucide/vue'
import { tienePermiso } from './reglasPermisos'

/**
 * Menú principal según la matriz definitiva del líder.
 * "Órdenes" se quitó: la orden es la factura, un solo módulo.
 * `module` se usa para decidir si el rol ve la opción.
 * `icon` es un componente SVG de Lucide, no un emoji: se ve igual en todos los sistemas.
 */
export const menuItems = [
  { label: 'Inicio', to: '/', icon: Home },
  {
    label: 'Gestión de empresas',
    icon: Building2,
    roles: ['admin'],
    children: [
      { label: 'Empresas', to: '/empresas', icon: Building2, module: 'empresas' },
      { label: 'Bodegas', to: '/bodegas', icon: Warehouse, module: 'bodegas' },
      { label: 'Productos', to: '/tipos', icon: Tags, module: 'tipos' },
    ],
  },
  {
    label: 'Gestión de bodegas',
    icon: Warehouse,
    roles: ['empresa'],
    children: [
      { label: 'Bodegas', to: '/bodegas', icon: Warehouse, module: 'bodegas' },
      { label: 'Mis bodegueros', to: '/bodegueros', icon: Users },
      { label: 'Productos', to: '/tipos', icon: Tags, module: 'tipos' },
    ],
  },
  { label: 'Productos', to: '/tipos', icon: Tags, module: 'tipos', excludeRoles: ['admin', 'empresa'] },
  {
    label: 'Gestión de usuarios',
    icon: Users,
    roles: ['admin'],
    children: [
      { label: 'Usuarios', to: '/usuarios', icon: Users, module: 'usuarios' },
      { label: 'Roles y permisos', to: '/roles', icon: ShieldCheck, module: 'roles' },
    ],
  },
  { label: 'Facturas', to: '/facturas', icon: ReceiptText, module: 'facturas' },
  { label: 'Estadísticas', to: '/estadisticas', icon: ChartColumn, module: 'estadisticas' },
]

function itemPermitido(item, role, permisos) {
  if (item.excludeRoles && item.excludeRoles.includes(role)) return false
  if (item.roles && !item.roles.includes(role)) return false
  return !item.module || tienePermiso(permisos, role, item.module, 'view')
}

/**
 * Opciones del menú según los permisos reales de la sesión.
 * `permisos` viene de `/login` o `/me`; si no viene, se usa la matriz del rol.
 * Los grupos con `children` filtran sus subopciones y se ocultan si quedan vacíos.
 */
export function visibleMenuFor(role, permisos) {
  const resultado = []
  for (const item of menuItems) {
    if (!itemPermitido(item, role, permisos)) continue
    if (Array.isArray(item.children)) {
      const hijos = item.children.filter((hijo) => itemPermitido(hijo, role, permisos))
      if (!hijos.length) continue
      resultado.push({ ...item, children: hijos })
    } else {
      resultado.push(item)
    }
  }
  return resultado
}
