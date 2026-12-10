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
    redirect: { name: 'bodegas' },
    meta: { roles: ['empresa'] },
  },
]
