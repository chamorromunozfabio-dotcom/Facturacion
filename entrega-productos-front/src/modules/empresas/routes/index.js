export default [
  {
    path: 'empresas',
    name: 'empresas',
    component: () => import('../views/EmpresasView.vue'),
    meta: { permission: 'empresas:view' },
  },
  {
    path: 'mi-empresa',
    name: 'mi-empresa',
    component: () => import('../views/MiEmpresaView.vue'),
    // Solo el rol empresa: la propia empresa se edita a sí misma.
    meta: { roles: ['empresa'], permission: 'mi_empresa:view' },
  },
]
