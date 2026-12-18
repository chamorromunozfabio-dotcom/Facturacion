export default [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/InicioSesionView.vue'),
    meta: { public: true },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('../views/RegistroEmpresaView.vue'),
    meta: { public: true },
  },
  {
    path: '/perfil',
    name: 'perfil',
    component: () => import('../views/PerfilView.vue'),
  },
]
