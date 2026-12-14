/**
 * Datos falsos para poder desarrollar hoy sin esperar al backend.
 * Se activan con VITE_USE_MOCKS=true en .env.
 * Campos ajustados a lo que respondió el backend.
 * Roles: admin, empresa, bodeguero y cliente.
 */

import { coincideBusqueda, normalizarTextoBusqueda } from '../utils/normalizarBusqueda'

export const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms))

export const PROVISIONAL_ROLES = ['admin', 'empresa', 'bodeguero', 'cliente']

export const mockUser = {
  id: 1,
  nombre: 'Usuario Demo (frontend)',
  correo: 'demo@entrega.com',
  rol: 'admin',
}

/** Cuentas de prueba para entrar con cada rol sin esperar al backend. */
export const MOCK_ACCOUNTS = [
  {
    correo: 'admin@entrega.com',
    contrasena: 'Admin123*',
    pista: 'Admin',
    user: { id: 1, nombre: 'Ana Pérez', correo: 'admin@entrega.com', rol: 'admin' },
  },
  {
    correo: 'luis@entrega.com',
    contrasena: 'Bodega123*',
    pista: 'Bodeguero',
    user: {
      id: 2,
      nombre: 'Luis Gómez',
      correo: 'luis@entrega.com',
      rol: 'bodeguero',
      empresa: { id: 1, razon_social: 'Distribuidora Andina S.A.S.', estado: 'activa' },
    },
  },
  {
    correo: 'juan@cliente.com',
    contrasena: 'Cliente123*',
    pista: 'Cliente',
    user: {
      id: 3,
      nombre: 'Juan Pérez',
      correo: 'juan@cliente.com',
      rol: 'cliente',
      cliente_id: 3,
    },
  },
  {
    correo: 'empresa@entrega.com',
    contrasena: 'Empresa123*',
    pista: 'Empresa',
    user: {
      id: 4,
      nombre: 'Distribuidora Andina',
      correo: 'empresa@entrega.com',
      rol: 'empresa',
      empresa: {
        id: 1,
        razon_social: 'Distribuidora Andina S.A.S.',
        nit: '900123456-1',
        representante: 'Ana Torres',
        correo: 'empresa@entrega.com',
        telefono: '3001234567',
        direccion: 'Calle 10 # 20-30',
        estado: 'activa',
        fecha_registro: '2026-11-10T09:00:00',
        total_bodegas: 2,
        total_bodegueros: 3,
      },
    },
  },
]

/** Genera una factura completa (detalle) a partir de los datos mínimos. */
function factura({
  id,
  numero,
  estado,
  cliente,
  trazabilidad = {},
  empresa = { id: 1, razon_social: 'Distribuidora Andina S.A.S.', nit: '900123456-1' },
}) {
  return {
    id,
    numero,
    numero_factura: numero,
    empresa_id: empresa.id,
    empresa_nombre: empresa.razon_social,
    estado,
    fecha_emision: '2026-11-18T10:30:00',
    fecha_vencimiento: null,
    cliente_id: cliente.id,
    cliente_nombre: cliente.nombre,
    total: 36750,
    forma_pago: 'contado',
    medio_pago: 'transferencia',
    moneda: 'COP',
    emisor: {
      razon_social: 'Entrega de Productos S.A.S.',
      nit: '900123456-1',
      direccion: 'Calle 1 # 2-3',
      telefono: '3000000000',
      correo: 'facturacion@entrega.com',
    },
    adquiriente: {
      id: cliente.id,
      nombre: cliente.nombre,
      tipo_documento: cliente.tipo_documento ?? 'CC',
      numero_documento: cliente.numero_documento ?? '',
      direccion: cliente.direccion ?? '',
      telefono: cliente.telefono ?? '',
      correo: cliente.correo ?? '',
    },
    bodega: { id: 1, nombre: 'Bodega Central', recibe_nombre: 'María Rodríguez' },
    detalle: [
      {
        linea: 1,
        tipo_id: 5,
        descripcion: 'Arroz 500 g',
        cantidad: 10,
        precio_unitario: 3500,
        descuento_porcentaje: 0,
        iva_porcentaje: 5,
        subtotal: 35000,
        valor_descuento: 0,
        valor_iva: 1750,
        total_linea: 36750,
      },
    ],
    totales: {
      subtotal: 35000,
      total_descuento: 0,
      base_gravable: 35000,
      total_iva: 1750,
      total: 36750,
    },
    observaciones: 'Entregar en portería',
    pie_pagina: '',
    validacion_electronica: { cufe: '', qr: '', fecha_validacion: '' },
    software: { nombre: 'Entrega de Productos', version: '1.0.0', fabricante: '' },
    trazabilidad: {
      creada_por: 'Ana Pérez',
      fecha_entrega: null,
      fecha_respuesta: null,
      motivo_rechazo: null,
      firma: null,
      fecha_recepcion: null,
      ...trazabilidad,
    },
  }
}

const clienteJuan = {
  id: 3,
  nombre: 'Juan Pérez',
  tipo_documento: 'CC',
  numero_documento: '1020304050',
  direccion: 'Calle 10 # 20-30',
  telefono: '3001234567',
  correo: 'juan@cliente.com',
}

const rowsByResource = {
  empresas: [
    {
      id: 1,
      razon_social: 'Distribuidora Andina S.A.S.',
      nit: '900123456-1',
      correo: 'empresa@entrega.com',
      telefono: '3001234567',
      direccion: 'Calle 10 # 20-30',
      representante: 'Ana Torres',
      estado: 'activa',
      motivo_rechazo: null,
      fecha_registro: '2026-11-10T09:00:00',
      total_bodegueros: 3,
      total_bodegas: 2,
      total_facturas: 45,
    },
    {
      id: 2,
      razon_social: 'Comercializadora del Caribe S.A.S.',
      nit: '900987654-2',
      correo: 'contacto@caribe.com',
      telefono: '3059876543',
      direccion: 'Avenida 20 # 30-40',
      representante: 'Luis Prado',
      estado: 'pendiente',
      motivo_rechazo: null,
      fecha_registro: '2026-11-20T14:30:00',
      total_bodegueros: 0,
      total_bodegas: 0,
      total_facturas: 0,
    },
    {
      id: 3,
      razon_social: 'Suministros del Pacífico S.A.S.',
      nit: '901222333-4',
      correo: 'gerencia@suministros.com',
      telefono: '3125557788',
      direccion: 'Carrera 5 # 10-15',
      representante: 'Sofía Ramírez',
      estado: 'rechazada',
      motivo_rechazo: 'El NIT no coincide con la cámara de comercio.',
      fecha_registro: '2026-11-15T11:00:00',
      total_bodegueros: 0,
      total_bodegas: 0,
      total_facturas: 0,
    },
    {
      id: 4,
      razon_social: 'Logística Nacional S.A.S.',
      nit: '900444555-6',
      correo: 'operaciones@logisticanacional.com',
      telefono: '3184445566',
      direccion: 'Calle 80 # 50-20',
      representante: 'Jorge Medina',
      estado: 'suspendida',
      motivo_rechazo: null,
      fecha_registro: '2026-10-05T08:00:00',
      total_bodegueros: 4,
      total_bodegas: 1,
      total_facturas: 120,
    },
  ],
  tipos: [
    { id: 1, nombre: 'Alimentos', bodega_id: 1, bodega_nombre: 'Bodega Central', empresa_id: 1 },
    { id: 2, nombre: 'Bebidas', bodega_id: 1, bodega_nombre: 'Bodega Central', empresa_id: 1 },
    { id: 3, nombre: 'Limpieza', bodega_id: 2, bodega_nombre: 'Bodega Norte', empresa_id: 2 },
  ],
  bodegas: [
    {
      id: 1,
      empresa_id: 1,
      empresa_nombre: 'Distribuidora Andina S.A.S.',
      nombre: 'Bodega Central',
      codigo: 'BOG-01',
      direccion: 'Calle Principal 123',
      ciudad: 'Bogotá',
      departamento: 'Cundinamarca',
      telefono: '3001234567',
      correo: 'bodega@entrega.com',
      bodeguero_id: 2,
      bodeguero_nombre: 'Luis Gómez',
      recibe_nombre: 'María Rodríguez',
      recibe_documento: '1020304050',
      recibe_cargo: 'Jefe de bodega',
      recibe_telefono: '3109876543',
    },
    {
      id: 2,
      empresa_id: 2,
      empresa_nombre: 'Comercializadora del Caribe S.A.S.',
      nombre: 'Bodega Norte',
      codigo: null,
      direccion: null,
      ciudad: 'Medellín',
      departamento: null,
      telefono: null,
      correo: null,
      recibe_nombre: 'Carlos López',
      recibe_documento: null,
      recibe_cargo: null,
      recibe_telefono: null,
    },
  ],
  facturasClientes: [
    {
      id: clienteJuan.id,
      nombre: clienteJuan.nombre,
      tipo_documento: clienteJuan.tipo_documento,
      numero_documento: clienteJuan.numero_documento,
    },
    {
      id: 5,
      nombre: 'María López',
      tipo_documento: 'CC',
      numero_documento: '1098765432',
      telefono: '3105557788',
      direccion: 'Calle 45 # 12-10',
      correo: 'maria@cliente.com',
    },
    {
      id: 6,
      nombre: 'Comercial Sur S.A.S.',
      tipo_documento: 'NIT',
      numero_documento: '900555111-2',
      telefono: '3204445566',
      direccion: 'Avenida 68 # 20-30',
      correo: 'compras@comercialsur.com',
    },
    {
      id: 7,
      nombre: 'Carlos Ruiz',
      tipo_documento: 'CE',
      numero_documento: '778899',
      telefono: '3012223344',
      direccion: 'Calle 12 # 4-5',
      correo: 'carlos@cliente.com',
    },
  ],
  usuarios: [
    { id: 1, nombre: 'Ana Pérez', correo: 'ana@entrega.com', rol: 'admin', rol_id: 1, permisos: [] },
    {
      id: 2,
      nombre: 'Luis Gómez',
      correo: 'luis@entrega.com',
      rol: 'bodeguero',
      rol_id: 2,
      empresa_id: 1,
      empresa_nombre: 'Distribuidora Andina S.A.S.',
      permisos: [],
    },
    {
      id: 3,
      nombre: 'Juan Pérez',
      correo: 'juan@cliente.com',
      rol: 'cliente',
      rol_id: 3,
      tipo_documento: 'CC',
      numero_documento: '1020304050',
      telefono: '3001234567',
      direccion: 'Calle 10 # 20-30',
      ciudad: 'Bogotá',
    },
    {
      id: 4,
      nombre: 'Distribuidora Andina',
      correo: 'empresa@entrega.com',
      rol: 'empresa',
      rol_id: 4,
      empresa_id: 1,
      empresa_nombre: 'Distribuidora Andina S.A.S.',
      tipo_documento: 'NIT',
      numero_documento: '900123456-1',
      telefono: '3001234567',
      direccion: 'Calle 10 # 20-30',
      ciudad: 'Bogotá',
    },
  ],
  permisos: [
    { id: 1, nombre: 'Crear órdenes', descripcion: 'Permite registrar órdenes' },
    { id: 2, nombre: 'Firmar recepción', descripcion: 'Permite recibir y firmar' },
  ],
  roles: [
    { id: 1, nombre: 'admin', descripcion: 'Acceso total', permisos: [] },
    { id: 2, nombre: 'bodeguero', descripcion: 'Gestión de bodega y órdenes', permisos: [] },
    { id: 3, nombre: 'cliente', descripcion: 'Consulta de órdenes y factura', permisos: [] },
    { id: 4, nombre: 'empresa', descripcion: 'Administra bodegas y equipo de su empresa', permisos: [] },
  ],
  facturas: [
    factura({ id: 1, numero: 'FE-0001', estado: 'emitida', cliente: clienteJuan }),
    factura({
      id: 2,
      numero: 'FE-0002',
      estado: 'pendiente',
      cliente: clienteJuan,
      trazabilidad: { fecha_entrega: '2026-11-18T11:00:00' },
    }),
    factura({
      id: 3,
      numero: 'FE-0003',
      estado: 'firmada',
      cliente: clienteJuan,
      trazabilidad: { firma: 'data:image/png;base64,YWJj' },
    }),
    factura({
      id: 4,
      numero: 'FE-0004',
      estado: 'rechazada',
      cliente: clienteJuan,
      trazabilidad: { motivo_rechazo: 'La cantidad no es la pedida' },
    }),
    factura({
      id: 5,
      numero: 'FE-0005',
      estado: 'recibida',
      cliente: clienteJuan,
      trazabilidad: { fecha_recepcion: '2026-11-18T15:00:00' },
    }),
    // Otra empresa: cada una tiene su propia numeración (FE-0001 se repite).
    factura({
      id: 6,
      numero: 'FE-0001',
      estado: 'emitida',
      cliente: clienteJuan,
      empresa: { id: 2, razon_social: 'Comercializadora del Caribe S.A.S.', nit: '900987654-2' },
    }),
  ],
}

/** Aplica una acción de estado sobre una factura del modo demo. */
export function mockFacturaAction(id, patch) {
  const found = rowsByResource.facturas?.find((row) => String(row.id) === String(id))
  if (found) {
    Object.assign(found, patch)
    // El motivo del rechazo vive en la trazabilidad del detalle.
    if (patch.motivo_rechazo) {
      found.trazabilidad = { ...(found.trazabilidad ?? {}), motivo_rechazo: patch.motivo_rechazo }
    }
  }
  return { id: Number(id), ...patch }
}

function rowsFor(resource) {
  return rowsByResource[resource] ?? [{ id: 1, nombre: 'Registro de ejemplo' }]
}

function withEmpresaEstado(resource, row) {
  if (!['usuarios', 'bodegas', 'tipos'].includes(resource) || !row?.empresa_id) return row
  const empresa = rowsByResource.empresas.find((e) => Number(e.id) === Number(row.empresa_id))
  if (!empresa) return row
  return { ...row, empresa_estado: empresa.estado }
}

export async function mockList(resource, params = {}) {
  await wait()
  const page = Number(params.page ?? 1)
  const limit = Number(params.limit ?? 10)
  const q = String(params.q ?? params.search ?? '')
  const all = rowsFor(resource).map((row) => withEmpresaEstado(resource, row))
  let filtered = normalizarTextoBusqueda(q)
    ? all.filter((row) =>
        resource === 'facturas'
          ? coincideBusqueda(
              [
                row.numero_factura,
                row.numero,
                row.cliente_nombre,
                row.bodega_nombre,
                row.bodega?.nombre,
                row.bodega_destino_nombre,
                row.bodega_destino?.nombre,
                row.empresa_nombre,
                row.empresa?.razon_social,
              ],
              q,
            )
          : coincideBusqueda(row, q),
      )
    : all

  // Cada bodega tiene su propio catálogo de tipos.
  if (params.bodega_id) {
    filtered = filtered.filter(
      (row) => row.bodega_id === undefined || String(row.bodega_id) === String(params.bodega_id),
    )
  }

  if (resource === 'facturas' && params.tipo_factura) {
    filtered = filtered.filter((row) => {
      const esTraslado = row.tipo_factura === 'traslado' || Boolean(row.bodega_destino_id)
      return params.tipo_factura === 'traslado' ? esTraslado : !esTraslado
    })
  }

  // El backend fuerza rol=cliente para bodeguero y permite cualquier rol al admin.
  if (params.rol) {
    filtered = filtered.filter((row) => row.rol === params.rol)
  }

  // Multiempresa: el admin filtra usuarios, bodegas, tipos y facturas por empresa.
  if (params.empresa_id) {
    filtered = filtered.filter(
      (row) => row.empresa_id === undefined || String(row.empresa_id) === String(params.empresa_id),
    )
  }

  // El listado de facturas filtra por un estado exacto (aceptando equivalencia pendiente/entregada);
  // en catálogos `estado: true` incluye los activos por defecto.
  if (params.estado === true) {
    filtered = filtered.filter((row) => row.estado !== false)
  } else if (params.estado !== undefined && params.estado !== '') {
    if (resource === 'facturas' && (params.estado === 'pendiente' || params.estado === 'entregada')) {
      filtered = filtered.filter((row) => row.estado === 'pendiente' || row.estado === 'entregada')
    } else if (resource === 'facturas' && params.estado === 'completada') {
      filtered = filtered.filter((row) => row.estado === 'firmada' || row.estado === 'recibida')
    } else {
      filtered = filtered.filter((row) => row.estado === params.estado)
    }
  }

  return {
    data: filtered.slice((page - 1) * limit, page * limit),
    total: filtered.length,
    page,
    limit,
  }
}

export async function mockGet(resource, id) {
  await wait()
  const found = rowsFor(resource).find((row) => String(row.id) === String(id))
  if (!found) throw new Error('Registro no encontrado')
  return found
}

export async function mockCreate(resource, payload) {
  await wait()
  return { id: Date.now(), ...payload }
}

export async function mockUpdate(resource, id, payload) {
  await wait()
  const list = rowsByResource[resource]
  const current = Array.isArray(list) ? list.find((row) => String(row.id) === String(id)) : null
  if (['usuarios', 'bodegas', 'tipos'].includes(resource) && payload?.estado === true && current?.empresa_id) {
    const empresa = rowsByResource.empresas.find((e) => Number(e.id) === Number(current.empresa_id))
    if (empresa && empresa.estado !== 'activa') {
      throw new Error('No se puede activar porque la empresa está suspendida o inactiva. Reactiva primero la empresa.')
    }
  }
  if (current) {
    Object.assign(current, payload)
    if (payload?.estado === false) delete current._desactivadoPorEmpresa
    return withEmpresaEstado(resource, { ...current })
  }
  return { id: Number(id), ...payload }
}

export async function mockRemove() {
  await wait()
  return { detail: 'Eliminado (modo demo)' }
}

/**
 * Registro público simulado.
 * El backend real decide si el cliente queda activo y si la empresa queda
 * pendiente; acá reproducimos ese comportamiento para probar la UI.
 */
export async function mockRegister(payload = {}) {
  await wait(350)
  const tipo = payload.tipo === 'empresa' ? 'empresa' : 'cliente'
  const correo = String(payload.correo ?? '').trim().toLowerCase()
  const existe =
    rowsByResource.usuarios.some((row) => String(row.correo).toLowerCase() === correo) ||
    rowsByResource.empresas.some((row) => String(row.correo).toLowerCase() === correo)
  if (existe) throw new Error('Ya existe una cuenta con ese correo.')

  if (tipo === 'empresa') {
    const empresa = {
      id: Date.now(),
      razon_social: String(payload.razon_social ?? '').trim(),
      nit: String(payload.nit ?? '').trim(),
      correo,
      telefono: String(payload.telefono ?? '').trim(),
      direccion: String(payload.direccion ?? '').trim(),
      representante: String(payload.representante ?? '').trim(),
      estado: 'pendiente',
      motivo_rechazo: null,
      fecha_registro: new Date().toISOString(),
      total_bodegueros: 0,
      total_bodegas: 0,
      total_facturas: 0,
    }
    rowsByResource.empresas.unshift(empresa)
    return {
      message: 'Empresa registrada. Queda pendiente de aprobación.',
      estado: 'pendiente',
      empresa,
    }
  }

  const usuario = {
    id: Date.now(),
    nombre: String(payload.nombre ?? '').trim(),
    correo,
    rol: 'cliente',
    rol_id: 3,
    tipo_documento: payload.tipo_documento ?? 'CC',
    numero_documento: payload.numero_documento ?? '',
    telefono: payload.telefono ?? '',
    permisos: [],
  }
  rowsByResource.usuarios.unshift(usuario)
  return { message: 'Cuenta creada. Ya puedes iniciar sesión.', user: usuario }
}

/** Búsqueda puntual de clientes para facturar (mínimo 5 caracteres). */
export async function mockBuscarClientes(q = '') {
  await wait(250)
  const texto = normalizarTextoBusqueda(q)
  if (texto.length < 3) return { data: [], total: 0, page: 1, limit: 20 }

  const data = rowsByResource.facturasClientes.filter((cliente) =>
    coincideBusqueda([cliente.nombre, cliente.numero_documento, cliente.correo], q),
  )
  return { data, total: data.length, page: 1, limit: 20 }
}

function syncEmpresaCascade(empresa) {
  const bodegaIds = new Set(
    rowsByResource.bodegas
      .filter((b) => Number(b.empresa_id) === Number(empresa.id))
      .map((b) => Number(b.id)),
  )
  const perteneceAEmpresa = (resource, row) =>
    Number(row.empresa_id) === Number(empresa.id) ||
    (resource === 'tipos' && row.bodega_id && bodegaIds.has(Number(row.bodega_id)))

  for (const resource of ['usuarios', 'bodegas', 'tipos']) {
    for (const row of rowsByResource[resource]) {
      if (!perteneceAEmpresa(resource, row)) continue
      if (empresa.estado === 'suspendida' || empresa.estado === 'rechazada') {
        if (row.estado !== false) {
          row._desactivadoPorEmpresa = true
          row.estado = false
        }
      } else if (empresa.estado === 'activa' && row._desactivadoPorEmpresa) {
        row.estado = true
        delete row._desactivadoPorEmpresa
      }
    }
  }
}

/** Aprueba, rechaza, suspende o reactiva una empresa en el modo demo. */
export async function mockCambiarEstadoEmpresa(id, payload = {}) {
  await wait()
  const empresa = rowsByResource.empresas.find((row) => String(row.id) === String(id))
  if (!empresa) throw new Error('Empresa no encontrada')
  empresa.estado = payload.estado ?? empresa.estado
  if (Object.hasOwn(payload, 'motivo_rechazo')) {
    empresa.motivo_rechazo = payload.motivo_rechazo || null
  }
  syncEmpresaCascade(empresa)
  return { ...empresa }
}

/** Cambia la contraseña de la cuenta de una empresa en modo demo. */
export async function mockCambiarContrasenaEmpresa(id, payload = {}) {
  await wait()
  const empresa = rowsByResource.empresas.find((row) => String(row.id) === String(id))
  if (!empresa) throw new Error('Empresa no encontrada')
  if (String(payload.contrasena_nueva ?? '').length < 8) {
    throw new Error('La nueva contraseña debe tener al menos 8 caracteres.')
  }
  return { detail: 'Contraseña actualizada correctamente' }
}

/** Actualiza los datos del usuario autenticado (y su empresa si aplica) en modo demo. */
export async function mockUpdateMe(payload = {}) {
  await wait()
  const result = {
    telefono: String(payload.telefono ?? '').trim(),
    direccion: String(payload.direccion ?? '').trim(),
  }
  if (payload.razon_social !== undefined || payload.representante !== undefined) {
    result.empresa = {
      razon_social: String(payload.razon_social ?? '').trim(),
      representante: String(payload.representante ?? '').trim(),
      correo: String(payload.correo ?? '').trim(),
      telefono: result.telefono,
      direccion: result.direccion,
    }
  }
  return result
}

/** Cambia la contraseña del usuario autenticado en modo demo. */
export async function mockChangePassword(payload = {}) {
  await wait()
  if (!String(payload.contrasena_actual ?? '').trim()) {
    throw new Error('La contraseña actual es obligatoria.')
  }
  if (String(payload.contrasena_nueva ?? '').length < 8) {
    throw new Error('La nueva contraseña debe tener al menos 8 caracteres.')
  }
  return { detail: 'Contraseña actualizada correctamente' }
}

function usuarioDemo(usuarioId) {
  const usuario = rowsByResource.usuarios.find((row) => row.id === Number(usuarioId))
  if (!usuario) throw new Error('Usuario no encontrado')
  return usuario
}

function permisosResumen(valores) {
  return valores
    .map((valor) => (typeof valor === 'object' ? valor.id : valor))
    .map((id) => rowsByResource.permisos.find((permiso) => permiso.id === Number(id)))
    .filter(Boolean)
    .map(({ id, nombre }) => ({ id, nombre }))
}

/** Permisos de un usuario en modo demo. */
export async function mockListPermisos(usuarioId) {
  await wait()
  const usuario = usuarioDemo(usuarioId)
  return { data: permisosResumen(usuario.permisos ?? []) }
}

/** Reemplaza todos los permisos de un usuario (PUT real). */
export async function mockSetPermisosUsuario(usuarioId, permisosIds = []) {
  await wait()
  const usuario = usuarioDemo(usuarioId)
  const ids = [...new Set(permisosIds.map(Number))]
  if (ids.some((id) => !rowsByResource.permisos.some((permiso) => permiso.id === id))) {
    throw new Error('Uno o más permisos no existen')
  }
  usuario.permisos = permisosResumen(ids)
  return { ...usuario }
}

/** Agrega un permiso a un usuario (POST real). */
export async function mockAddPermiso(usuarioId, permisoId) {
  await wait()
  const usuario = usuarioDemo(usuarioId)
  if (!rowsByResource.permisos.some((permiso) => permiso.id === Number(permisoId))) {
    throw new Error('Permiso no encontrado')
  }
  const ids = [...new Set([...(usuario.permisos ?? []).map((p) => p.id), Number(permisoId)])]
  usuario.permisos = permisosResumen(ids)
  return { ...usuario }
}

/** Quita un permiso a un usuario (DELETE real). */
export async function mockRemovePermiso(usuarioId, permisoId) {
  await wait()
  const usuario = usuarioDemo(usuarioId)
  if (!rowsByResource.permisos.some((permiso) => permiso.id === Number(permisoId))) {
    throw new Error('Permiso no encontrado')
  }
  usuario.permisos = (usuario.permisos ?? []).filter((p) => p.id !== Number(permisoId))
  return { ...usuario }
}

/** Reemplaza los permisos de un rol en modo demo y propaga el diferencial a sus usuarios. */
export async function mockSetPermisos(rolId, permisosIds = []) {
  await wait()
  const rol = rowsByResource.roles.find((row) => row.id === Number(rolId))
  if (!rol) throw new Error('Rol no encontrado')
  const idsAnteriores = new Set((rol.permisos ?? []).map((p) => Number(p.id)))
  const idsNuevos = [...new Set(permisosIds.map(Number))]
  const idsNuevosSet = new Set(idsNuevos)
  const agregados = idsNuevos.filter((id) => !idsAnteriores.has(id))
  const quitados = new Set([...idsAnteriores].filter((id) => !idsNuevosSet.has(id)))

  rol.permisos = permisosResumen(idsNuevos)
  for (const usuario of rowsByResource.usuarios) {
    if (usuario.rol !== rol.nombre && Number(usuario.rol_id) !== rol.id) continue
    const actuales = (usuario.permisos ?? []).map((p) => Number(p.id))
    const actualizados = [...new Set([...actuales.filter((id) => !quitados.has(id)), ...agregados])]
    usuario.permisos = permisosResumen(actualizados)
  }
  return { ...rol }
}

/** Serie temporal del modo demo: mismos nombres y tipos que usa el backend real. */
function seriePorFecha(periodo, valores) {
  const desde = new Date(`${periodo.desde}T00:00:00`)
  const hasta = new Date(`${periodo.hasta}T00:00:00`)
  const rango = Math.max(0, hasta.getTime() - desde.getTime())
  const iso = (fecha) =>
    `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(
      fecha.getDate(),
    ).padStart(2, '0')}`

  return {
    clave: 'por_fecha',
    titulo: 'Facturas en el periodo',
    tipo: 'linea',
    datos: valores.map((valor, index) => ({
      etiqueta: iso(
        new Date(desde.getTime() + (rango * index) / Math.max(1, valores.length - 1)),
      ),
      valor,
    })),
  }
}

/**
 * Resumen de estadísticas para el modo demo.
 * El backend filtra con el token; acá leemos el rol guardado para que las tres
 * cuentas de prueba vean un panel distinto sin depender de que exista el endpoint.
 * Las claves, etiquetas y tipos son los que devuelve el backend real.
 */
export async function mockResumenEstadisticas(params = {}) {
  let sesion = null
  try {
    sesion = JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    sesion = null
  }
  const rol = sesion?.rol ?? 'admin'

  const fecha_inicio = params.fecha_inicio || ''
  const fecha_fin = params.fecha_fin || ''
  const periodo = { fecha_inicio, fecha_fin }

  // Si no hay rango de fechas, se muestran todos los datos históricos (factor 1).
  const tieneRango = Boolean(fecha_inicio && fecha_fin)
  const dias = tieneRango
    ? Math.max(1, Math.round((new Date(fecha_fin) - new Date(fecha_inicio)) / 86400000) + 1 || 30)
    : 30
  const factorRango = tieneRango ? (dias <= 1 ? 0.15 : dias <= 7 ? 0.45 : 1) : 1
  const escalar = (n) => Math.max(0, Math.round(n * factorRango))

  const temporalBase = [
    { fecha: '2026-11-01', completadas: 4, rechazadas: 0 },
    { fecha: '2026-11-02', completadas: 7, rechazadas: 1 },
    { fecha: '2026-11-03', completadas: 5, rechazadas: 0 },
    { fecha: '2026-11-04', completadas: 9, rechazadas: 1 },
    { fecha: '2026-11-05', completadas: 6, rechazadas: 0 },
  ]
  const temporal = dias <= 1 ? temporalBase.slice(-1) : dias <= 7 ? temporalBase.slice(-3) : temporalBase

  if (rol === 'cliente') {
    const proveedores = [
      {
        id: 1,
        razon_social: 'Distribuidora Andina S.A.S.',
        nit: '900123456-1',
        total_pedidos: 12,
        aceptadas: 9,
        pendientes: 2,
        rechazadas: 1,
      },
      {
        id: 2,
        razon_social: 'Comercializadora del Caribe S.A.S.',
        nit: '900987654-2',
        total_pedidos: 5,
        aceptadas: 4,
        pendientes: 1,
        rechazadas: 0,
      },
    ]
    const filtrados = params.empresa_id
      ? proveedores.filter((p) => String(p.id) === String(params.empresa_id))
      : proveedores

    const aceptadas = params.estado && params.estado !== 'aceptadas' && params.estado !== 'todas'
      ? 0
      : escalar(filtrados.reduce((acc, p) => acc + p.aceptadas, 0))
    const pendientes = params.estado && params.estado !== 'pendientes' && params.estado !== 'todas'
      ? 0
      : escalar(filtrados.reduce((acc, p) => acc + p.pendientes, 0))
    const rechazadas = params.estado && params.estado !== 'rechazadas' && params.estado !== 'todas'
      ? 0
      : escalar(filtrados.reduce((acc, p) => acc + p.rechazadas, 0))

    const movimientosBase = [
      { factura_id: 88, empresa_id: 1, numero_factura: 'FE-0088', empresa: 'Distribuidora Andina S.A.S.', estado: 'pendiente', fecha: '2026-11-29' },
      { factura_id: 81, empresa_id: 2, numero_factura: 'FE-0081', empresa: 'Comercializadora del Caribe S.A.S.', estado: 'firmada', fecha: '2026-11-26' },
      { factura_id: 74, empresa_id: 1, numero_factura: 'FE-0074', empresa: 'Distribuidora Andina S.A.S.', estado: 'rechazada', fecha: '2026-11-20' },
    ].filter((m) => {
      if (params.empresa_id && String(m.empresa_id) !== String(params.empresa_id)) return false
      if (fecha_inicio && m.fecha < fecha_inicio) return false
      if (fecha_fin && m.fecha > fecha_fin) return false
      if (params.estado === 'pendientes') return m.estado === 'pendiente' || m.estado === 'entregada'
      if (params.estado === 'aceptadas') return m.estado === 'firmada' || m.estado === 'recibida'
      if (params.estado === 'rechazadas') return m.estado === 'rechazada'
      return true
    })

    return {
      periodo,
      generado_para: 'cliente',
      filtros_disponibles: {
        empresas: proveedores.map((p) => ({ id: p.id, nombre: p.razon_social, razon_social: p.razon_social })),
        bodegas: [],
        bodegueros: [],
        tipos: [],
        estados: ['todas', 'pendientes', 'aceptadas', 'rechazadas'],
      },
      estados_facturas: {
        emitida: 0,
        pendiente: pendientes,
        firmada: Math.round(aceptadas * 0.4),
        recibida: Math.max(0, aceptadas - Math.round(aceptadas * 0.4)),
        rechazada: rechazadas,
      },
      accion_requerida: { pendientes_recibir_o_firmar: pendientes },
      resumen_personal: { aceptadas, rechazadas },
      proveedores: filtrados.map((p) => ({
        id: p.id,
        razon_social: p.razon_social,
        nit: p.nit,
        total_pedidos: escalar(p.total_pedidos),
        aceptadas: escalar(p.aceptadas),
        rechazadas: escalar(p.rechazadas),
      })),
      ultimos_movimientos: movimientosBase,
    }
  }

  if (rol === 'bodeguero') {
    const productos = [
      { id: 1, tipo: 'Alimentos' },
      { id: 2, tipo: 'Bebidas' },
      { id: 3, tipo: 'Limpieza' },
    ]
    const normEstBod = (e) => (e === 'entregada' ? 'pendiente' : e)
    const idBod = Number(sesion?.id)
    const tienePropias = idBod && rowsByResource.facturas.some((f) => Number(f.creado_por_id) === idBod)
    const facturasBod = rowsByResource.facturas.filter((f) => {
      if (tienePropias && Number(f.creado_por_id) !== idBod) return false
      const fecha = String(f.fecha_emision ?? '').slice(0, 10)
      if (fecha_inicio && fecha && fecha < fecha_inicio) return false
      if (fecha_fin && fecha && fecha > fecha_fin) return false
      if (params.tipo_id) {
        const tieneTipo = (f.detalle ?? []).some((d) => Number(d.tipo_id) === Number(params.tipo_id))
        if (!tieneTipo) return false
      }
      if (params.estado && params.estado !== 'todas') {
        const est = normEstBod(f.estado)
        if (params.estado === 'pendientes' && est !== 'emitida' && est !== 'pendiente') return false
        if (params.estado === 'completadas' && est !== 'recibida') return false
        if (params.estado === 'rechazadas' && est !== 'rechazada') return false
      }
      return true
    })

    const normEst = (e) => (e === 'entregada' ? 'pendiente' : e)
    const porDespachar = facturasBod.filter((f) => normEst(f.estado) === 'emitida').length
    const sinFirma = facturasBod.filter((f) => normEst(f.estado) === 'pendiente').length
    const firmadasBod = facturasBod.filter((f) => normEst(f.estado) === 'firmada').length
    const recibidasBod = facturasBod.filter((f) => normEst(f.estado) === 'recibida').length
    const rechazadas = facturasBod.filter((f) => normEst(f.estado) === 'rechazada').length
    const totalAsignadas = facturasBod.length
    const porcentaje = totalAsignadas ? Number(((recibidasBod / totalAsignadas) * 100).toFixed(1)) : 0

    const mapaFechas = new Map()
    for (const f of facturasBod) {
      const fec = String(f.fecha_emision ?? '').slice(0, 10)
      if (!fec) continue
      const item = mapaFechas.get(fec) ?? { fecha: fec, completadas: 0, rechazadas: 0 }
      if (f.estado === 'recibida') item.completadas += 1
      else if (f.estado === 'rechazada') item.rechazadas += 1
      mapaFechas.set(fec, item)
    }
    const serieReal = Array.from(mapaFechas.values()).sort((a, b) => a.fecha.localeCompare(b.fecha))

    const mapaTipos = new Map()
    for (const f of facturasBod.filter((fac) => fac.estado === 'recibida')) {
      for (const d of f.detalle ?? []) {
        const nombre = d.tipo_nombre ?? productos.find((p) => p.id === Number(d.tipo_id))?.tipo ?? 'Otros'
        mapaTipos.set(nombre, (mapaTipos.get(nombre) ?? 0) + (Number(d.cantidad ?? 1) || 1))
      }
    }
    const totalProd = Array.from(mapaTipos.values()).reduce((a, b) => a + b, 0) || 1
    const sumarMontoBod = (ests) =>
      facturasBod
        .filter((f) => ests.includes(normEst(f.estado)))
        .reduce((acc, f) => acc + (Number(f.total ?? 0) || 0), 0)

    return {
      periodo,
      generado_para: 'bodeguero',
      filtros_disponibles: {
        empresas: [],
        bodegas: [],
        bodegueros: [],
        tipos: productos.map((p) => ({ id: p.id, nombre: p.tipo })),
        estados: ['todas', 'pendientes', 'completadas', 'rechazadas'],
      },
      kpis: [
        { clave: 'facturas', titulo: 'Total de facturas registradas', valor: totalAsignadas, formato: 'numero' },
        { clave: 'facturado', titulo: 'Total facturado', valor: sumarMontoBod(['recibida']), formato: 'moneda' },
        { clave: 'pendientes', titulo: 'Pendientes de firma', valor: sinFirma, formato: 'numero' },
        {
          clave: 'rechazadas',
          titulo: 'Rechazadas',
          valor: rechazadas,
          formato: 'numero',
          alerta: rechazadas > 0,
        },
      ],
      estados_facturas: {
        emitida: porDespachar,
        pendiente: sinFirma,
        firmada: firmadasBod,
        recibida: recibidasBod,
        rechazada: rechazadas,
      },
      facturacion: {
        cantidad: totalAsignadas,
        facturado: sumarMontoBod(['recibida']),
        por_facturar: sumarMontoBod(['emitida', 'pendiente', 'firmada']),
        rechazado: sumarMontoBod(['rechazada']),
      },
      serie_temporal: serieReal.length ? serieReal : temporal,
      meta_turno: { completadas: recibidasBod, total_asignadas: totalAsignadas, porcentaje },
      cola_operativa: { por_despachar: porDespachar, esperando_firma: sinFirma, rechazadas },
      por_tipo: Array.from(mapaTipos.entries()).map(([nombre, cantidad]) => ({
        nombre,
        cantidad,
        porcentaje: Number(((cantidad / totalProd) * 100).toFixed(1)),
      })),
      incidencias_recientes: facturasBod
        .filter((f) => f.estado === 'rechazada')
        .slice(0, 5)
        .map((f) => ({
          factura_id: f.id,
          numero_factura: f.numero,
          cliente: f.cliente_nombre,
          motivo_rechazo: f.trazabilidad?.motivo_rechazo ?? 'Rechazada en entrega',
          fecha: String(f.fecha_emision ?? '').slice(0, 10),
        })),
    }
  }

  if (rol === 'empresa') {
    const empIdSesion = Number(sesion?.empresa?.id ?? sesion?.empresa_id ?? 1)
    const tieneEmpresa = rowsByResource.facturas.some((f) => Number(f.empresa_id) === empIdSesion)
    const empTarget = tieneEmpresa ? empIdSesion : 1

    const bodegasBase = [
      { id: 1, bodeguero_id: 2, bodeguero: 'Luis Gómez', nombre: 'Bodega Central' },
      { id: 2, bodeguero_id: 7, bodeguero: 'Carlos Ruiz', nombre: 'Bodega Norte' },
    ]
    let bodegasFiltradasEmp = bodegasBase
    if (params.bodega_id) bodegasFiltradasEmp = bodegasFiltradasEmp.filter((b) => String(b.id) === String(params.bodega_id))
    if (params.bodeguero_id) bodegasFiltradasEmp = bodegasFiltradasEmp.filter((b) => String(b.bodeguero_id) === String(params.bodeguero_id))

    const facturasEmp = rowsByResource.facturas.filter((f) => {
      if (Number(f.empresa_id) !== empTarget) return false
      const fecha = String(f.fecha_emision ?? '').slice(0, 10)
      if (fecha_inicio && fecha && fecha < fecha_inicio) return false
      if (fecha_fin && fecha && fecha > fecha_fin) return false
      if (params.bodega_id && Number(f.bodega_id ?? f.bodega?.id) !== Number(params.bodega_id)) return false
      if (params.bodeguero_id && Number(f.creado_por_id ?? 2) !== Number(params.bodeguero_id)) return false
      if (params.tipo_id && !(f.detalle ?? []).some((d) => Number(d.tipo_id) === Number(params.tipo_id))) return false
      return true
    })

    const normEst = (e) => (e === 'entregada' ? 'pendiente' : e)
    const contarEmp = (est) => facturasEmp.filter((f) => normEst(f.estado) === est).length
    const emitidasEmp = contarEmp('emitida')
    const pendientesEmp = contarEmp('pendiente')
    const firmadasEmp = contarEmp('firmada')
    const recibidasEmp = contarEmp('recibida')
    const rechazadasEmp = contarEmp('rechazada')
    const totalEmp = facturasEmp.length
    const tasaAceptacion = totalEmp ? Number((((firmadasEmp + recibidasEmp) / totalEmp) * 100).toFixed(1)) : 0
    const tasaRechazo = totalEmp ? Number(((rechazadasEmp / totalEmp) * 100).toFixed(1)) : 0

    const sucursales = bodegasFiltradasEmp.map((b) => {
      const fb = facturasEmp.filter((f) => Number(f.bodega_id ?? f.bodega?.id ?? 1) === b.id)
      const compList = fb.filter((f) => f.estado === 'recibida')
      const comp = compList.length
      const rech = fb.filter((f) => f.estado === 'rechazada').length
      const pend = fb.filter((f) => f.estado !== 'recibida' && f.estado !== 'rechazada').length
      const totalFacturado = compList.reduce((acc, f) => acc + (Number(f.total ?? 0) || 0), 0)
      return {
        id: b.id,
        nombre: b.nombre,
        bodeguero: b.bodeguero,
        emitidas: fb.length,
        completadas: comp,
        pendientes: pend,
        rechazadas: rech,
        total_facturado: Math.round(totalFacturado),
        efectividad: fb.length ? Number(((comp / fb.length) * 100).toFixed(1)) : 0,
      }
    })

    const mapaFechasEmp = new Map()
    for (const f of facturasEmp) {
      const fec = String(f.fecha_emision ?? '').slice(0, 10)
      if (!fec) continue
      const item = mapaFechasEmp.get(fec) ?? { fecha: fec, completadas: 0, rechazadas: 0 }
      if (f.estado === 'recibida') item.completadas += 1
      else if (f.estado === 'rechazada') item.rechazadas += 1
      mapaFechasEmp.set(fec, item)
    }
    const serieEmp = Array.from(mapaFechasEmp.values()).sort((a, b) => a.fecha.localeCompare(b.fecha))

    const mapaTiposEmp = new Map()
    for (const f of facturasEmp.filter((fac) => fac.estado === 'recibida')) {
      for (const d of f.detalle ?? []) {
        const nombre = d.tipo_nombre ?? 'Alimentos'
        const qty = Number(d.cantidad ?? 1) || 1
        const monto = Number(d.total_linea ?? d.subtotal ?? f.total ?? 0) || 0
        const prev = mapaTiposEmp.get(nombre) ?? { cantidad: 0, monto: 0 }
        mapaTiposEmp.set(nombre, { cantidad: prev.cantidad + qty, monto: prev.monto + monto })
      }
    }
    const totalMontoEmp = Array.from(mapaTiposEmp.values()).reduce((a, b) => a + b.monto, 0) || 1
    const sumarMontoEmp = (ests) =>
      facturasEmp.filter((f) => ests.includes(normEst(f.estado))).reduce((a, f) => a + (Number(f.total ?? 0) || 0), 0)

    return {
      periodo,
      generado_para: 'empresa',
      filtros_disponibles: {
        empresas: [],
        bodegas: bodegasBase.map((b) => ({ id: b.id, nombre: b.nombre })),
        bodegueros: [{ id: 2, nombre: 'Luis Gómez' }, { id: 7, nombre: 'Carlos Ruiz' }],
        tipos: [{ id: 1, nombre: 'Alimentos' }, { id: 2, nombre: 'Bebidas' }, { id: 3, nombre: 'Limpieza' }],
        estados: [],
      },
      kpis: [
        { clave: 'total', titulo: 'Total de facturas registradas', valor: totalEmp, formato: 'numero' },
        { clave: 'pendientes', titulo: 'Pendientes de firma', valor: pendientesEmp, formato: 'numero' },
        { clave: 'tasa_aceptacion', titulo: 'Tasa de aceptación', valor: tasaAceptacion, formato: 'porcentaje' },
        {
          clave: 'tasa_rechazo',
          titulo: 'Tasa de rechazo',
          valor: tasaRechazo,
          formato: 'porcentaje',
          alerta: true,
        },
      ],
      estados_facturas: {
        emitida: emitidasEmp,
        pendiente: pendientesEmp,
        firmada: firmadasEmp,
        recibida: recibidasEmp,
        rechazada: rechazadasEmp,
      },
      facturacion: {
        cantidad: totalEmp,
        facturado: sumarMontoEmp(['recibida']),
        por_facturar: sumarMontoEmp(['emitida', 'pendiente', 'firmada']),
        rechazado: sumarMontoEmp(['rechazada']),
      },
      serie_temporal: serieEmp,
      sucursales,
      resumen_bodegas: { activas: bodegasFiltradasEmp.length, totales: bodegasFiltradasEmp.length },
      resumen_bodegueros: { activos: bodegasFiltradasEmp.length, totales: bodegasFiltradasEmp.length },
      ranking_bodegueros: sucursales
        .map((s, idx) => ({
          id: bodegasFiltradasEmp[idx].bodeguero_id,
          nombre: s.bodeguero,
          bodega: s.nombre,
          completadas: s.completadas,
          total_facturado: s.total_facturado,
          efectividad: s.efectividad,
        }))
        .sort((a, b) => (b.total_facturado - a.total_facturado) || (b.completadas - a.completadas)),
      por_tipo: Array.from(mapaTiposEmp.entries()).map(([nombre, v]) => ({
        nombre,
        cantidad: v.cantidad,
        monto: Math.round(v.monto),
        porcentaje: Number(((v.monto / totalMontoEmp) * 100).toFixed(1)),
      })),
    }
  }

  // Rol: admin (centro de comando SaaS calculado en vivo sobre los datos de la plataforma)
  let empresasVivas = [...rowsByResource.empresas]
  if (params.empresa_id) {
    empresasVivas = empresasVivas.filter((e) => String(e.id) === String(params.empresa_id))
  }
  if (params.estado) {
    empresasVivas = empresasVivas.filter((e) => e.estado === params.estado)
  }

  const activas = empresasVivas.filter((e) => e.estado === 'activa').length
  const pendientesAprobacion = empresasVivas.filter((e) => e.estado === 'pendiente').length
  const suspendidasRechazadas = empresasVivas.filter(
    (e) => e.estado === 'suspendida' || e.estado === 'rechazada',
  ).length

  const empresaIds = new Set(empresasVivas.map((e) => Number(e.id)))
  const rolDeUsuario = (u) => {
    const directo = String(u.rol?.nombre ?? u.rol ?? u.rol_nombre ?? '').toLowerCase()
    if (directo) return directo
    const porId = rowsByResource.roles.find((r) => Number(r.id) === Number(u.rol_id))
    return String(porId?.nombre ?? '').toLowerCase()
  }
  const usuariosScope = rowsByResource.usuarios.filter((u) => {
    if (!params.empresa_id && !params.estado) return true
    if (u.empresa_id != null) return empresaIds.has(Number(u.empresa_id))
    return false
  })
  const esUsuarioActivo = (u) => u.estado !== false && u.estado !== 0 && u.estado !== 'inactivo'
  const contarRol = (r) => usuariosScope.filter((u) => rolDeUsuario(u) === r).length
  const usuariosPorRol = {
    admin: contarRol('admin'),
    empresa: Math.max(contarRol('empresa'), empresasVivas.length),
    bodeguero: contarRol('bodeguero'),
    cliente: contarRol('cliente'),
  }
  const usuariosTotal =
    usuariosPorRol.admin + usuariosPorRol.empresa + usuariosPorRol.bodeguero + usuariosPorRol.cliente
  const usuariosActivos = usuariosScope.filter(esUsuarioActivo).length
  const usuariosInactivos = Math.max(0, usuariosTotal - usuariosActivos)

  const bodegasFiltradas = rowsByResource.bodegas.filter(
    (b) => (!params.empresa_id && !params.estado) || empresaIds.has(Number(b.empresa_id)),
  )
  const bodegasActivas = bodegasFiltradas.filter(
    (b) => b.estado !== false && b.estado !== 'inactiva' && b.estado !== 0,
  ).length
  const bodegasTotales = bodegasFiltradas.length

  const facturasVivas = rowsByResource.facturas.filter((f) => {
    if ((params.empresa_id || params.estado) && !empresaIds.has(Number(f.empresa_id))) return false
    const fecha = String(f.fecha_emision ?? '').slice(0, 10)
    if (fecha_inicio && fecha && fecha < fecha_inicio) return false
    if (fecha_fin && fecha && fecha > fecha_fin) return false
    return true
  })
  const contarFactura = (est) =>
    facturasVivas.filter((f) => (f.estado === 'entregada' ? 'pendiente' : f.estado) === est).length
  const emitidas = contarFactura('emitida')
  const pendientesF = contarFactura('pendiente')
  const firmadas = contarFactura('firmada')
  const recibidas = contarFactura('recibida')
  const rechazadasF = contarFactura('rechazada')
  const volumenFacturas = facturasVivas.length
  const sumarMonto = (estados) =>
    facturasVivas
      .filter((f) => estados.includes(f.estado === 'entregada' ? 'pendiente' : f.estado))
      .reduce((acc, f) => acc + (Number(f.total ?? f.valor_total ?? 0) || 0), 0)
  const facturadoMonto = sumarMonto(['recibida'])
  const porFacturarMonto = sumarMonto(['emitida', 'pendiente', 'firmada'])
  const rechazadoMonto = sumarMonto(['rechazada'])

  const mapaAdminFechas = new Map()
  for (const f of facturasVivas) {
    const fec = String(f.fecha_emision ?? '').slice(0, 10)
    if (!fec) continue
    const item = mapaAdminFechas.get(fec) ?? { fecha: fec, completadas: 0, rechazadas: 0 }
    if (f.estado === 'recibida') item.completadas += 1
    else if (f.estado === 'rechazada') item.rechazadas += 1
    mapaAdminFechas.set(fec, item)
  }
  const serieAdmin = Array.from(mapaAdminFechas.values()).sort((a, b) => a.fecha.localeCompare(b.fecha))

  return {
    periodo,
    generado_para: 'admin',
    filtros_disponibles: {
      empresas: rowsByResource.empresas.map((e) => ({ id: e.id, nombre: e.razon_social, razon_social: e.razon_social })),
      bodegas: [],
      bodegueros: [],
      tipos: [],
      estados: ['activa', 'pendiente', 'suspendida', 'rechazada'],
    },
    estados_facturas: {
      emitida: emitidas,
      pendiente: pendientesF,
      firmada: firmadas,
      recibida: recibidas,
      rechazada: rechazadasF,
    },
    facturacion: {
      cantidad: volumenFacturas,
      facturado: facturadoMonto,
      por_facturar: porFacturarMonto,
      rechazado: rechazadoMonto,
    },
    serie_temporal: serieAdmin.length ? serieAdmin : temporal,
    gobernanza: {
      empresas_activas: activas,
      empresas_pendientes: pendientesAprobacion,
      empresas_suspendidas_rechazadas: suspendidasRechazadas,
      clientes_globales: usuariosPorRol.cliente,
      usuarios_total: usuariosTotal,
      usuarios_por_rol: usuariosPorRol,
      volumen_facturas: volumenFacturas,
    },
    plataforma: {
      usuarios_total: usuariosTotal,
      usuarios_activos: usuariosActivos,
      usuarios_inactivos: usuariosInactivos,
      usuarios_por_rol: usuariosPorRol,
      bodegas_activas: bodegasActivas,
      bodegas_totales: bodegasTotales,
      empresas_activas: activas,
      empresas_pendientes: pendientesAprobacion,
      empresas_suspendidas_rechazadas: suspendidasRechazadas,
      total_facturas: volumenFacturas,
    },
    salud_ciclo: {
      completadas_pct: volumenFacturas
        ? Number(((recibidas / facturasVivas.length) * 100).toFixed(1))
        : 0,
      en_transito_pct: volumenFacturas
        ? Number((((emitidas + pendientesF + firmadas) / facturasVivas.length) * 100).toFixed(1))
        : 0,
      rechazadas_pct: volumenFacturas
        ? Number(((rechazadasF / facturasVivas.length) * 100).toFixed(1))
        : 0,
    },
    ranking_empresas: empresasVivas.map((e) => {
      const facs = facturasVivas.filter((f) => Number(f.empresa_id) === Number(e.id))
      const noRechazadas = facs.filter((f) => f.estado !== 'rechazada')
      const completadas = facs.filter((f) => f.estado === 'recibida')
      const totalFacturado = completadas.reduce(
        (acc, f) => acc + (Number(f.total ?? f.valor_total ?? 0) || 0),
        0,
      )
      const bds = bodegasFiltradas.filter((b) => Number(b.empresa_id) === Number(e.id)).length
      return {
        id: e.id,
        razon_social: e.razon_social,
        bodegas: bds,
        facturas: noRechazadas.length,
        completadas: completadas.length,
        total_facturado: Math.round(totalFacturado),
        efectividad: noRechazadas.length
          ? Number(((completadas.length / noRechazadas.length) * 100).toFixed(1))
          : 0,
      }
    }),
  }
}

/** Notificaciones de ejemplo según el rol autenticado para la campanita superior. */
export function notificacionesPorRol(rol) {
  if (rol === 'admin') {
    return [
      {
        id: 'adm-1',
        titulo: 'Empresa pendiente de aprobación',
        detalle: 'Comercializadora del Caribe S.A.S. espera revisión.',
        to: '/empresas',
      },
      {
        id: 'adm-2',
        titulo: 'Resumen de plataforma actualizado',
        detalle: 'Revisa el estado general y ranking de empresas.',
        to: '/estadisticas',
      },
    ]
  }
  if (rol === 'cliente') {
    return [
      {
        id: 'cli-1',
        titulo: 'Facturas pendientes por firmar',
        detalle: 'Tienes entregas esperando tu firma y confirmación.',
        to: '/facturas',
      },
    ]
  }
  if (rol === 'bodeguero') {
    return [
      {
        id: 'bod-1',
        titulo: 'Factura emitida lista para entregar',
        detalle: 'Revisa los despachos pendientes en tu bodega.',
        to: '/facturas',
      },
      {
        id: 'bod-2',
        titulo: 'Factura rechazada por cliente',
        detalle: 'Hay una incidencia reciente que requiere seguimiento.',
        to: '/facturas',
      },
    ]
  }
  if (rol === 'empresa') {
    return [
      {
        id: 'emp-1',
        titulo: 'Factura rechazada recientemente',
        detalle: 'Revisa el motivo de rechazo en Facturas.',
        to: '/facturas',
      },
      {
        id: 'emp-2',
        titulo: 'Desempeño de tus bodegas',
        detalle: 'Consulta la distribución por estado en Estadísticas.',
        to: '/estadisticas',
      },
    ]
  }
  return []
}
