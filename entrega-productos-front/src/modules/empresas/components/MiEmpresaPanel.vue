<script setup>
import { computed, onMounted, ref } from 'vue'
import AlertMessage from '../../../shared/ui/AlertMessage.vue'
import { getErrorMessage } from '../../../shared/api/clienteHttp'
import { actualizarPerfil, cambiarContrasena } from '../../auth/api/perfilApi'
import { saveUser } from '../../auth/config/almacenSesion'
import { useAuthStore } from '../../auth/store/authStore'
import empresasApi from '../api/empresasApi'
import EmpresaEditModal from './EmpresaEditModal.vue'
import EmpresaGestionPanel from './EmpresaGestionPanel.vue'

const auth = useAuthStore()
const miEmpresaDetalle = ref(null)
const editEmpresaOpen = ref(false)
const editEmpresaSaving = ref(false)
const editPasswordSaving = ref(false)
const alert = ref(null)

const miEmpresa = computed(() => {
  const base = auth.user?.empresa ?? {}
  return {
    ...base,
    id: auth.empresaId ?? base.id ?? null,
    razon_social: auth.empresaNombre || base.razon_social || auth.userName || 'Mi empresa',
    representante: base.representante || auth.user?.representante || auth.user?.nombre || '',
    fecha_registro: base.fecha_registro || auth.user?.fecha_registro || auth.user?.created_at || '',
    estado: base.estado || 'activa',
    nit: base.nit || auth.user?.nit || '',
    correo: base.correo || auth.user?.correo || '',
    telefono: base.telefono || auth.user?.telefono || '',
    direccion: base.direccion || auth.user?.direccion || '',
    ciudad: base.ciudad || auth.user?.ciudad || '',
    ...(miEmpresaDetalle.value ?? {}),
  }
})

onMounted(async () => {
  if (typeof auth.fetchMe === 'function') {
    await auth.fetchMe().catch(() => {})
  }
  if (!auth.empresaId || typeof empresasApi.get !== 'function') return
  try {
    const res = await empresasApi.get(auth.empresaId)
    if (res?.id) miEmpresaDetalle.value = res
  } catch {
    // Si el rol empresa no tiene acceso a /empresas/:id, usamos los datos de /me.
  }
})

async function guardarMiEmpresa(payload) {
  editEmpresaSaving.value = true
  alert.value = null
  try {
    const actualizado = await actualizarPerfil(payload)
    if (auth.user) {
      const empresaActualizada = {
        ...(auth.user.empresa ?? {}),
        ...payload,
        ...(actualizado?.empresa ?? {}),
      }
      auth.user = {
        ...auth.user,
        ...(actualizado ?? {}),
        empresa: empresaActualizada,
      }
      await saveUser(auth.user)
    }
    miEmpresaDetalle.value = {
      ...(miEmpresaDetalle.value ?? {}),
      ...payload,
      ...(actualizado?.empresa ?? {}),
    }
    editEmpresaOpen.value = false
    alert.value = {
      type: 'success',
      message: 'Datos de tu empresa actualizados correctamente.',
    }
  } catch (error) {
    alert.value = { type: 'error', message: getErrorMessage(error) }
  } finally {
    editEmpresaSaving.value = false
  }
}

async function guardarMiPassword(payload) {
  editPasswordSaving.value = true
  alert.value = null
  try {
    await cambiarContrasena({
      contrasena_actual: payload.contrasena_actual,
      contrasena_nueva: payload.contrasena_nueva,
    })
    editEmpresaOpen.value = false
    alert.value = {
      type: 'success',
      message: 'Contraseña actualizada correctamente.',
    }
  } catch (error) {
    alert.value = { type: 'error', message: getErrorMessage(error) }
  } finally {
    editPasswordSaving.value = false
  }
}
</script>

<template>
  <AlertMessage
    v-if="alert"
    :type="alert.type"
    :message="alert.message"
    @close="alert = null"
  />

  <EmpresaGestionPanel
    :empresa="miEmpresa"
    :show-volver="false"
    :can-edit-empresa="true"
    :es-mi-empresa="true"
    @editar="editEmpresaOpen = true"
  />

  <EmpresaEditModal
    :open="editEmpresaOpen"
    :empresa="miEmpresa"
    :saving="editEmpresaSaving"
    :password-saving="editPasswordSaving"
    :es-mi-empresa="true"
    @close="editEmpresaOpen = false"
    @submit="guardarMiEmpresa"
    @password-submit="guardarMiPassword"
  />
</template>
