import { computed, ref } from 'vue'
import empresasApi from '../api/empresas'
import { getErrorMessage } from '../../../shared/api/axios'
import { tienePermiso } from '../../../shared/config/permissions'
import { useAuthStore } from '../../auth/store/auth'
import { saveUser } from '../../auth/config/sessionTokens'

/**
 * Perfil "Mi empresa": la cuenta con rol `empresa` ve y edita los datos de
 * SU propia empresa. El NIT y el estado son del backend y no se editan acá.
 * El admin no usa esta pantalla: él solo aprueba, rechaza, suspende y elimina.
 */
export function useMiEmpresa() {
  const auth = useAuthStore()

  const empresaId = computed(() => Number(auth.user?.empresa?.id) || null)
  const canEdit = computed(() => tienePermiso(auth.permisos, auth.role, 'mi_empresa', 'edit'))
  const empresa = ref(null)
  const loading = ref(false)
  const alert = ref(null)

  const formOpen = ref(false)
  const form = ref({})
  const saving = ref(false)

  const passwordOpen = ref(false)
  const passwordForm = ref({ contrasena_actual: '', contrasena_nueva: '', confirmar: '' })
  const passwordSaving = ref(false)
  const passwordFields = [
    { key: 'contrasena_actual', label: 'Contraseña actual', type: 'password', required: true, minLength: 8 },
    {
      key: 'contrasena_nueva',
      label: 'Nueva contraseña',
      type: 'password',
      required: true,
      minLength: 8,
      hint: 'Mínimo 8 caracteres.',
    },
    { key: 'confirmar', label: 'Confirmar nueva contraseña', type: 'password', required: true, minLength: 8 },
  ]

  const fields = [
    { key: 'razon_social', label: 'Razón social', required: true, maxLength: 100 },
    { key: 'representante', label: 'Representante legal', required: true, maxLength: 100 },
    { key: 'correo', label: 'Correo', type: 'email', required: true, noSpaces: true, maxLength: 100 },
    {
      key: 'telefono',
      label: 'Teléfono',
      required: true,
      digitsOnly: true,
      minLength: 7,
      maxLength: 15,
      hint: 'Solo números, entre 7 y 15.',
    },
    { key: 'direccion', label: 'Dirección', required: true, maxLength: 200 },
  ]

  async function load() {
    if (!empresaId.value) {
      alert.value = { type: 'error', message: 'Tu cuenta no tiene una empresa asociada.' }
      return
    }
    loading.value = true
    try {
      // GET /empresas/{id}: el backend debe permitirlo a la propia empresa.
      const data = await empresasApi.get(empresaId.value)
      empresa.value = { ...data, ...(auth.user?.empresa ?? {}) }
      form.value = {
        razon_social: empresa.value.razon_social ?? '',
        representante: empresa.value.representante ?? '',
        correo: empresa.value.correo ?? '',
        telefono: empresa.value.telefono ?? '',
        direccion: empresa.value.direccion ?? '',
      }
    } catch (e) {
      // Respaldo con lo que trae la sesión mientras el backend expone el GET.
      empresa.value = { ...(auth.user?.empresa ?? {}), incompleto: true }
      alert.value = {
        type: 'error',
        message: `No se pudieron cargar los datos completos de tu empresa: ${getErrorMessage(e)}`,
      }
    } finally {
      loading.value = false
    }
  }

  function openForm() {
    if (empresa.value?.incompleto) return
    formOpen.value = true
  }

  function closeForm() {
    formOpen.value = false
  }

  function openPassword() {
    passwordForm.value = { contrasena_actual: '', contrasena_nueva: '', confirmar: '' }
    passwordOpen.value = true
  }

  function closePassword() {
    passwordOpen.value = false
  }

  async function savePassword(payload) {
    if (payload.contrasena_nueva !== payload.confirmar) {
      alert.value = { type: 'error', message: 'Las contraseñas nuevas no coinciden.' }
      return
    }
    passwordSaving.value = true
    try {
      await empresasApi.cambiarContrasena(empresaId.value, {
        contrasena_actual: payload.contrasena_actual,
        contrasena_nueva: payload.contrasena_nueva,
      })
      passwordOpen.value = false
      alert.value = { type: 'success', message: 'Contraseña actualizada correctamente.' }
    } catch (e) {
      alert.value = { type: 'error', message: getErrorMessage(e) }
    } finally {
      passwordSaving.value = false
    }
  }

  async function save(payload) {
    saving.value = true
    try {
      // PUT /empresas/{id}: el backend debe permitirlo a la propia empresa
      // y rechazar cambios de NIT o estado desde acá.
      const actualizada = await empresasApi.update(empresaId.value, payload)
      empresa.value = { ...empresa.value, ...actualizada, ...payload }
      // La razón social se ve en el layout: la reflejamos en la sesión.
      if (auth.user) {
        auth.user.empresa = { ...(auth.user.empresa ?? {}), ...payload }
        await saveUser(auth.user)
      }
      formOpen.value = false
      alert.value = { type: 'success', message: 'Datos guardados. Tu empresa quedó actualizada.' }
    } catch (e) {
      alert.value = { type: 'error', message: getErrorMessage(e) }
    } finally {
      saving.value = false
    }
  }

  return {
    empresa,
    canEdit,
    loading,
    alert,
    fields,
    form,
    formOpen,
    saving,
    passwordFields,
    passwordForm,
    passwordOpen,
    passwordSaving,
    load,
    openForm,
    closeForm,
    save,
    openPassword,
    closePassword,
    savePassword,
  }
}
