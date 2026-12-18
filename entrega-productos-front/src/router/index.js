import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../modules/autenticacion/store/autenticacionStore'
import { tienePermiso } from '../shared/config/reglasPermisos'
import LayoutPrincipal from '../modules/layout/layouts/LayoutPrincipal.vue'

import autenticacionRoutes from '../modules/autenticacion/routes/autenticacionRoutes'
import gestionRoutes from '../modules/gestion/routes/gestionRoutes'
import empresasRoutes from '../modules/empresas/routes/empresasRoutes'
import estadisticasRoutes from '../modules/estadisticas/routes/estadisticasRoutes'
import facturasRoutes from '../modules/facturas/routes/facturasRoutes'
import inicioRoutes from '../modules/inicio/routes/inicioRoutes'
import permisosRoutes from '../modules/permisos/routes/permisosRoutes'

const porNombre = (rutas, nombre) => rutas.find((r) => r.name === nombre)

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    ...autenticacionRoutes.filter((r) => r.meta?.public),
    {
      path: '/',
      component: LayoutPrincipal,
      children: [
        porNombre(inicioRoutes, 'inicio'),
        porNombre(autenticacionRoutes, 'perfil'),
        porNombre(gestionRoutes, 'tipos'),
        porNombre(gestionRoutes, 'bodegas'),
        porNombre(gestionRoutes, 'bodegueros'),
        { path: 'gestion-usuarios', redirect: { name: 'usuarios' } },
        porNombre(gestionRoutes, 'usuarios'),
        ...empresasRoutes,
        { path: 'permisos', redirect: { name: 'roles' } },
        porNombre(gestionRoutes, 'roles'),
        // "Órdenes" se eliminó: la orden es la factura. Redirigimos las rutas viejas.
        ...facturasRoutes,
        ...estadisticasRoutes,
      ],
    },
    porNombre(inicioRoutes, 'not-found'),
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()

  if (to.meta.public) {
    if (auth.isAuthenticated && (to.name === 'login' || to.name === 'register')) {
      return { name: 'inicio' }
    }
    return true
  }

  if (!auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  // El acceso depende SOLO del permiso real de la sesión, no del rol: el admin
  // puede dar, por ejemplo, "tipos_view" a un cliente y el backend ya responde 200.
  // El backend además bloquea con 403; acá solo evitamos mostrar una página que
  // la sesión no puede usar (por ejemplo, si le quitaron "ver facturas").
  if (to.meta.permission) {
    const [modulo, accion] = to.meta.permission.split(':')
    if (!tienePermiso(auth.permisos, auth.role, modulo, accion)) {
      return { name: 'inicio' }
    }
  }

  // Rutas exclusivas de un rol cuando `meta.roles` está definido.
  if (to.meta.roles && !to.meta.roles.includes(auth.role)) {
    return { name: 'inicio' }
  }

  return true
})

export default router
