<script setup>
import PaginaCrud from '../../../shared/ui/PaginaCrud.vue'
import BotonLimpiarFiltros from '../../../shared/ui/BotonLimpiarFiltros.vue'
import SelectorPestanas from '../../../shared/ui/SelectorPestanas.vue'
import EtiquetaEstado from '../../../shared/ui/EtiquetaEstado.vue'
import { computed, ref } from 'vue'
import rolesApi from '../api/rolesApi'
import usuariosApi from '../api/usuariosApi'
import RolesView from './RolesView.vue'
import { quitarVacios } from '../utils/helpersCrud'
import {
  ROLES_POR_DEFECTO,
  camposCliente,
  normalizarUsuarioFila,
  resolveRolId,
} from '../utils/camposUsuarios'
import { useAuthStore } from '../../autenticacion/store/autenticacionStore'
import { useCrud } from '../composables/useCrud'
import EmpresaSelect from '../../empresas/components/EmpresaSelect.vue'
import { campoEmpresa, empresaParams, useEmpresaFiltro } from '../../empresas/composables/useEmpresaFiltro'

const auth = useAuthStore()
const isBodeguero = computed(() => auth.role === 'bodeguero')
const isEmpresa = computed(() => auth.role === 'empresa')
const { esAdmin, empresaId, empresaOpciones, cargarEmpresas } = useEmpresaFiltro()
const roleFilter = ref('')
const rolesDisponibles = ref([])
const vistaActiva = ref('usuarios')
const tabsUsuarios = [
  { value: 'usuarios', label: 'Usuarios' },
  { value: 'roles', label: 'Roles y permisos' },
]

function cambiarVista(vista) {
  vistaActiva.value = vista
  if (vista === 'usuarios') cargarRoles()
}

const roleOptions = computed(() => {
  const activos = rolesDisponibles.value
    .filter((rol) => rol.estado !== false)
    .map((rol) => ({ value: Number(rol.id), label: rol.nombre }))
  const opciones = activos.length ? activos : ROLES_POR_DEFECTO
  // La empresa solo puede crear y editar bodegueros de su propio equipo.
  return isEmpresa.value ? opciones.filter((rol) => rol.label === 'bodeguero') : opciones
})

// Las cuentas de rol `empresa` se gestionan en Empresas y ya no existe rol `cliente`.
const visibleRoleOptions = computed(() =>
  roleOptions.value.filter((rol) => rol.label !== 'empresa' && rol.label !== 'cliente'),
)

const rowsVisibles = computed(() =>
  rows.value.map((usuario) =>
    normalizarUsuarioFila(usuario, roleOptions.value, empresaOpciones.value),
  ),
)

function nombreRol(id) {
  return roleOptions.value.find((rol) => rol.value === Number(id))?.label ?? ''
}

const columns = computed(() => [
  { key: 'nombre', label: 'Nombre' },
  { key: 'correo', label: 'Correo' },
  { key: 'rol', label: 'Rol' },
  ...(esAdmin.value ? [{ key: 'empresa_nombre', label: 'Empresa' }] : []),
  { key: 'numero_documento', label: 'Documento' },
  { key: 'estado', label: 'Estado' },
])

const baseFields = [
  { key: 'nombre', label: 'Nombre', required: true, maxLength: 100 },
  {
    key: 'correo',
    label: 'Correo',
    type: 'email',
    required: true,
    noSpaces: true,
    hint: 'Ej. nombre@empresa.com.',
  },
  {
    key: 'contrasena',
    label: 'Contraseña',
    type: 'password',
    required: true,
    minLength: 8,
    hint: 'Mínimo 8 caracteres.',
  },
  { key: 'rol_id', label: 'Rol', type: 'select', required: true },
]

const effectiveRole = computed(() => {
  if (isEmpresa.value) return 'bodeguero'
  return roleFilter.value
})

const fields = computed(() => {
  const list = baseFields
    .filter((field) => field.key !== 'rol_id' || !isEmpresa.value)
    .map((field) =>
      field.key === 'rol_id' ? { ...field, options: visibleRoleOptions.value } : { ...field },
    )
  // El admin ve siempre la ficha completa del usuario (documento, teléfono, dirección y ciudad).
  if (esAdmin.value) {
    list.push(...camposCliente(form.value.tipo_documento))
  }
  // Multiempresa: el admin debe elegir la empresa al crear/editar un bodeguero.
  if (esAdmin.value && nombreRol(form.value.rol_id) === 'bodeguero') {
    list.push(campoEmpresa(empresaOpciones.value))
  }
  if (editing.value) {
    const password = list.find((field) => field.key === 'contrasena')
    password.required = false
    password.label = 'Contraseña (vacía = no cambiar)'
  }
  return list
})

async function cargarRoles() {
  try {
    const result = await rolesApi.list({ page: 1, limit: 100 })
    if (result.data?.length) rolesDisponibles.value = result.data
  } catch {
    // Si falla, seguimos con los roles por defecto para no bloquear el formulario.
  }
}

function cleanPayload(payload) {
  const clean = quitarVacios(payload)
  if (isEmpresa.value) {
    // La empresa solo crea bodegueros de su equipo: el backend asigna rol y empresa por token.
    delete clean.rol_id
    delete clean.empresa_id
  } else if (clean.rol_id !== undefined) {
    clean.rol_id = Number(clean.rol_id)
  }
  if (esAdmin.value && clean.empresa_id !== undefined) {
    clean.empresa_id = Number(clean.empresa_id)
  }
  return clean
}

const {
  canCreate, canEdit, canDelete, createLabel, confirmacion,
  rows, total, page, limit, q, loading, alert,
  modalOpen, editing, form, saving, confirmOpen, deleting, removing,
  openCreate, openEdit, save, askDelete, confirmDelete, toggleEstado,
} = useCrud({
  modulo: 'usuarios',
  api: usuariosApi,
  columns,
  fields,
  createLabel: 'Nuevo usuario',
  emptyForm: () => {
    const empty = Object.fromEntries(fields.value.map((field) => [field.key, '']))
    if (isEmpresa.value) {
      empty.rol_id = roleOptions.value.find((rol) => rol.label === 'bodeguero')?.value ?? 2
    }
    return empty
  },
  formFromRow: (row) => ({
    nombre: row.nombre ?? '',
    correo: row.correo ?? '',
    contrasena: '',
    rol_id: resolveRolId(row, roleOptions.value),
    empresa_id: row.empresa_id ?? row.empresa?.id ?? '',
    tipo_documento: row.tipo_documento ?? '',
    numero_documento: row.numero_documento ?? '',
    telefono: row.telefono ?? '',
    direccion: row.direccion ?? '',
    ciudad: row.ciudad ?? '',
  }),
  actualParaCambios: (row) => normalizarUsuarioFila(row, roleOptions.value, empresaOpciones.value),
  normalizarCambio: (key, valor) =>
    key === 'rol_id' || key === 'empresa_id'
      ? valor === '' || valor == null
        ? ''
        : String(valor)
      : valor,
  transformarFila: (usuario) => normalizarUsuarioFila(usuario, roleOptions.value, empresaOpciones.value),
  filtrarFila: (usuario) => usuario.rol !== 'empresa' && usuario.rol !== 'cliente',
  cleanPayload,
  duplicateMessage: 'Ya existe un usuario con ese correo. Probá con otro.',
  mensajes: {
    creado: (clean) => `Usuario creado. "${clean.nombre}" ya puede iniciar sesión.`,
    actualizado: 'Usuario actualizado. Los cambios ya están guardados.',
    eliminado: 'Usuario eliminado. Ya no tiene acceso.',
    sinCambios: 'No hay cambios: el usuario ya estaba guardado.',
    fallbackGuardar: 'No se pudo guardar el usuario.',
  },
  confirmacion: {
    titulo: 'Eliminar usuario',
    mensaje: 'El usuario perderá el acceso. Esta acción no se puede deshacer.',
  },
  paramsExtra: () => ({
    ...(effectiveRole.value ? { rol: effectiveRole.value } : {}),
    ...empresaParams(esAdmin.value, empresaId.value),
  }),
  filtros: [roleFilter, empresaId],
  antesDeAbrir: () => {
    cargarEmpresas()
    return cargarRoles()
  },
  alMontar: cargarRoles,
})
</script>

<template>
  <RolesView v-if="esAdmin && vistaActiva === 'roles'">
    <template #header-actions>
      <SelectorPestanas
        :model-value="vistaActiva"
        :options="tabsUsuarios"
        label="Secciones de gestión de usuarios"
        @update:model-value="cambiarVista"
      />
    </template>
  </RolesView>

  <PaginaCrud
    v-else
    titulo="Usuarios"
    descripcion="Crea usuarios y asigna su rol de acceso."
    :alert="alert"
    :columns="columns"
    :rows="rowsVisibles"
    :total="total"
    :page="page"
    :limit="limit"
    :q="q"
    :loading="loading"
    :create-label="createLabel"
    :can-create="canCreate"
    :can-edit="canEdit"
    :can-delete="canDelete"
    :can-toggle-estado="true"
    :can-toggle-row="(row) => row.id !== auth.user?.id"
    :can-delete-row="(row) => row.rol !== 'admin'"
    :can-edit-row="(row) => row.rol !== 'admin'"
    :modal-open="modalOpen"
    :editing="editing"
    :fields="fields"
    :form="form"
    :saving="saving"
    crear-titulo="Nuevo usuario"
    editar-titulo="Editar usuario"
    crear-submit-label="Crear usuario"
    :confirm-open="confirmOpen"
    :confirm-titulo="confirmacion.titulo"
    :confirm-mensaje="confirmacion.mensaje"
    :deleting="deleting"
    :removing="removing"
    @update:q="q = $event"
    @update:page="page = $event"
    @create="openCreate"
    @edit="openEdit"
    @delete="askDelete"
    @toggle-estado="toggleEstado"
    @update:model-value="form = $event"
    @submit="save"
    @close-modal="modalOpen = false"
    @confirm="confirmDelete"
    @cancel="confirmOpen = false"
    @close-alert="alert = null"
  >
    <template v-if="esAdmin" #header-actions>
      <SelectorPestanas
        :model-value="vistaActiva"
        :options="tabsUsuarios"
        label="Secciones de gestión de usuarios"
        @update:model-value="cambiarVista"
      />
    </template>
    <template #cell-estado="{ value }">
      <EtiquetaEstado :estado="value === false ? 'Inactivo' : 'Activo'" />
    </template>
    <template #filter>
      <label v-if="!isBodeguero && !isEmpresa" class="filter">
        Filtrar por rol
        <select v-model="roleFilter" data-test="role-filter">
          <option value="">Todos</option>
          <option
            v-for="rol in visibleRoleOptions"
            :key="rol.value"
            :value="rol.label"
            :data-test="`role-filter-option-${rol.value}`"
          >
            {{ rol.label }}
          </option>
        </select>
      </label>
      <EmpresaSelect v-if="esAdmin" v-model="empresaId" :empresas="empresaOpciones" />
      <BotonLimpiarFiltros
        :visible="Boolean(roleFilter || empresaId || q)"
        @click="roleFilter = ''; empresaId = ''; q = ''"
      />
    </template>
  </PaginaCrud>
</template>

<style scoped>
.filter { display: flex; align-items: center; gap: 10px; font-size: 0.9rem; }
.filter select { border: 1px solid #d1d5db; border-radius: 8px; padding: 8px 10px; }
</style>
