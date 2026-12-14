<script setup>
import { computed, toRef } from 'vue'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Hash,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  Plus,
  Power,
  Search,
  User,
  Users,
  Warehouse,
} from '@lucide/vue'
import AlertaMensaje from '../../../shared/ui/AlertaMensaje.vue'
import ModalFormulario from '../../../shared/ui/ModalFormulario.vue'
import EtiquetaEstado from '../../../shared/ui/EtiquetaEstado.vue'
import { useEmpresaGestion } from '../composables/useEmpresaGestion'

const props = defineProps({
  empresa: { type: Object, required: true },
  showVolver: { type: Boolean, default: true },
  canEditEmpresa: { type: Boolean, default: true },
  canCreate: { type: Boolean, default: true },
  canCreateBodeguero: { type: Boolean, default: true },
  esMiEmpresa: { type: Boolean, default: false },
})

const puedeCrearEnTab = computed(() =>
  tab.value === 'bodegueros' ? props.canCreateBodeguero : props.canCreate,
)

const emit = defineEmits(['volver', 'editar'])

const {
  tab,
  q,
  loading,
  alert,
  bodegas,
  bodegueros,
  productosPage,
  productosLimit,
  productosTotal,
  productosLoading,
  bodegasVisibles,
  bodeguerosVisibles,
  productosVisibles,
  modalOpen,
  editing,
  form,
  saving,
  fields,
  modalTitulos,
  openCreate,
  openEdit,
  save,
  toggleEstado,
  estaActivo,
} = useEmpresaGestion(toRef(props, 'empresa'), { esMiEmpresa: props.esMiEmpresa })

function etiquetaEstado(item) {
  const activo = estaActivo(item)
  if (tab.value === 'bodegas') return activo ? 'Activa' : 'Inactiva'
  return activo ? 'Activo' : 'Inactivo'
}

const iniciales = computed(() => {
  const palabras = String(props.empresa?.razon_social ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!palabras.length) return 'EM'
  if (palabras.length === 1) return palabras[0].slice(0, 2).toUpperCase()
  return `${palabras[0][0]}${palabras[1][0]}`.toUpperCase()
})

const tabs = computed(() => [
  { value: 'bodegas', label: 'Bodegas', count: bodegas.value.length, icon: Warehouse },
  { value: 'bodegueros', label: 'Bodegueros', count: bodegueros.value.length, icon: Users },
  { value: 'productos', label: 'Productos', count: productosTotal.value, icon: Package },
])

const productosTotalPages = computed(() =>
  Math.max(1, Math.ceil(productosTotal.value / productosLimit)),
)
const productosFirst = computed(() =>
  productosTotal.value === 0 ? 0 : (productosPage.value - 1) * productosLimit + 1,
)
const productosLast = computed(() =>
  productosVisibles.value.length > 0
    ? productosFirst.value + productosVisibles.value.length - 1
    : 0,
)

const botonCrearTexto = computed(() => {
  if (tab.value === 'bodegas') return 'Nueva bodega'
  if (tab.value === 'bodegueros') return 'Nuevo bodeguero'
  return 'Nuevo producto'
})

const listaActiva = computed(() => {
  if (tab.value === 'bodegas') return bodegasVisibles.value
  if (tab.value === 'bodegueros') return bodeguerosVisibles.value
  return productosVisibles.value
})

const emptyStateInfo = computed(() => {
  if (q.value.trim()) {
    return {
      icon: Search,
      titulo: 'No encontramos coincidencias',
      descripcion: `No hay resultados para "${q.value.trim()}" en esta pestaña.`,
      mostrarCrear: false,
    }
  }
  if (tab.value === 'bodegas') {
    return {
      icon: Warehouse,
      titulo: 'Aún no hay bodegas registradas',
      descripcion: 'Crea la primera bodega de esta empresa para empezar a operar.',
      mostrarCrear: true,
    }
  }
  if (tab.value === 'bodegueros') {
    return {
      icon: Users,
      titulo: 'Aún no hay bodegueros registrados',
      descripcion: 'Agrega bodegueros para asignarlos a las bodegas de esta empresa.',
      mostrarCrear: true,
    }
  }
  return {
    icon: Package,
    titulo: 'Aún no hay productos registrados',
    descripcion: 'Registra productos asociados a las bodegas de esta empresa.',
    mostrarCrear: true,
  }
})
</script>

<template>
  <div class="gestion-panel" data-test="empresa-gestion-panel">
    <nav v-if="showVolver" class="breadcrumb-nav">
      <button
        type="button"
        class="breadcrumb-link"
        data-test="volver-empresas"
        @click="emit('volver')"
      >
        <ArrowLeft :size="16" aria-hidden="true" />
        <span>Volver a empresas</span>
      </button>
    </nav>

    <header class="empresa-hero" data-test="empresa-gestion-header">
      <div class="empresa-hero__perfil">
        <div class="empresa-hero__avatar" aria-hidden="true">{{ iniciales }}</div>
        <div class="empresa-hero__info">
          <div class="empresa-hero__titulo">
            <h1>{{ empresa.razon_social }}</h1>
            <EtiquetaEstado :estado="empresa.estado" />
          </div>
          <ul class="empresa-hero__meta">
            <li v-if="empresa.nit">
              <Hash :size="14" aria-hidden="true" />
              <span>NIT {{ empresa.nit }}</span>
            </li>
            <li v-if="empresa.correo">
              <Mail :size="14" aria-hidden="true" />
              <span>{{ empresa.correo }}</span>
            </li>
            <li v-if="empresa.telefono">
              <Phone :size="14" aria-hidden="true" />
              <span>{{ empresa.telefono }}</span>
            </li>
            <li v-if="empresa.direccion || empresa.ciudad">
              <MapPin :size="14" aria-hidden="true" />
              <span>{{ empresa.ciudad || empresa.direccion }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div v-if="canEditEmpresa" class="empresa-hero__acciones">
        <button
          type="button"
          class="btn-accion-empresa"
          data-test="editar-empresa-gestionada"
          @click="emit('editar', empresa)"
        >
          <Pencil :size="15" aria-hidden="true" />
          <span>Editar datos</span>
        </button>
      </div>
    </header>

    <AlertaMensaje
      v-if="alert"
      :type="alert.type"
      :message="alert.message"
      @close="alert = null"
    />

    <div class="gestion-toolbar">
      <div class="gestion-tabs" role="tablist" aria-label="Secciones de la empresa">
        <button
          v-for="item in tabs"
          :key="item.value"
          type="button"
          role="tab"
          :aria-selected="String(tab === item.value)"
          :data-test="`tab-${item.value}`"
          class="gestion-tab"
          :class="{ 'gestion-tab--activa': tab === item.value }"
          @click="tab = item.value"
        >
          <component :is="item.icon" :size="16" aria-hidden="true" />
          <span>{{ item.label }}</span>
          <span class="gestion-tab__count">{{ item.count }}</span>
        </button>
      </div>

      <div class="gestion-controles">
        <div class="search-box">
          <Search :size="16" class="search-box__icon" aria-hidden="true" />
          <input
            v-model="q"
            type="search"
            class="search-box__input"
            data-test="gestion-search"
            placeholder="Buscar..."
            aria-label="Buscar en la pestaña actual"
          />
        </div>

        <button
          v-if="puedeCrearEnTab"
          type="button"
          class="btn-crear"
          data-test="gestion-create"
          @click="openCreate"
        >
          <Plus :size="16" aria-hidden="true" />
          <span>{{ botonCrearTexto }}</span>
        </button>
      </div>
    </div>

    <div v-if="loading || (tab === 'productos' && productosLoading)" class="estado-carga">
      Cargando registros de la empresa…
    </div>

    <template v-else>
      <div v-if="listaActiva.length" class="cards-grid" data-test="gestion-cards-grid">
      <article
        v-for="item in listaActiva"
        :key="`${tab}-${item.id}`"
        class="recurso-card"
        data-test="recurso-card"
      >
        <header class="recurso-card__head">
          <h3>{{ item.nombre }}</h3>
          <EtiquetaEstado :estado="etiquetaEstado(item)" />
        </header>

        <ul v-if="tab === 'bodegas'" class="recurso-card__datos">
          <li>
            <User :size="14" aria-hidden="true" />
            <span>{{ item.bodeguero_nombre || 'Sin asignar' }}</span>
          </li>
          <li>
            <MapPin :size="14" aria-hidden="true" />
            <span>{{ item.ciudad || 'Sin ciudad' }}</span>
          </li>
          <li>
            <Phone :size="14" aria-hidden="true" />
            <span>{{ item.telefono || 'Sin teléfono' }}</span>
          </li>
        </ul>

        <ul v-else-if="tab === 'bodegueros'" class="recurso-card__datos">
          <li>
            <Mail :size="14" aria-hidden="true" />
            <span>{{ item.correo }}</span>
          </li>
          <li>
            <CreditCard :size="14" aria-hidden="true" />
            <span>{{ item.numero_documento || 'Sin documento' }}</span>
          </li>
          <li>
            <Warehouse :size="14" aria-hidden="true" />
            <span>{{ item.bodegas_nombres }}</span>
          </li>
        </ul>

        <ul v-else class="recurso-card__datos">
          <li>
            <Warehouse :size="14" aria-hidden="true" />
            <span>{{ item.bodega_nombre || 'General' }}</span>
          </li>
        </ul>

        <footer class="recurso-card__foot">
          <button
            type="button"
            class="btn-card"
            data-test="card-editar"
            @click="openEdit(item)"
          >
            <Pencil :size="13" aria-hidden="true" />
            <span>Editar</span>
          </button>
          <button
            type="button"
            class="btn-card"
            :class="estaActivo(item) ? 'btn-card--desactivar' : 'btn-card--activar'"
            data-test="card-toggle-estado"
            @click="toggleEstado(item)"
          >
            <Power :size="13" aria-hidden="true" />
            <span>{{ estaActivo(item) ? 'Desactivar' : 'Activar' }}</span>
          </button>
        </footer>
      </article>
      </div>

      <div
        v-if="tab === 'productos' && productosTotal > productosLimit"
        class="productos-pager"
        data-test="productos-pager"
      >
        <span class="productos-pager__info">
          Mostrando {{ productosFirst }}-{{ productosLast }} de {{ productosTotal }}
        </span>
        <div class="productos-pager__actions">
          <button
            type="button"
            class="btn-card"
            data-test="productos-prev"
            :disabled="productosPage <= 1"
            @click="productosPage = Math.max(1, productosPage - 1)"
          >
            <ChevronLeft :size="14" aria-hidden="true" />
            <span>Anterior</span>
          </button>
          <span class="productos-pager__page">
            Página {{ productosPage }} de {{ productosTotalPages }}
          </span>
          <button
            type="button"
            class="btn-card"
            data-test="productos-next"
            :disabled="productosPage >= productosTotalPages"
            @click="productosPage = Math.min(productosTotalPages, productosPage + 1)"
          >
            <span>Siguiente</span>
            <ChevronRight :size="14" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div v-if="!listaActiva.length" class="empty-state" data-test="gestion-empty-state">
        <component :is="emptyStateInfo.icon" :size="42" class="empty-state__icon" aria-hidden="true" />
        <h2>{{ emptyStateInfo.titulo }}</h2>
        <p>{{ emptyStateInfo.descripcion }}</p>
        <button
          v-if="emptyStateInfo.mostrarCrear && puedeCrearEnTab"
          type="button"
          class="btn-crear"
          data-test="empty-create"
          @click="openCreate"
        >
          <Plus :size="16" aria-hidden="true" />
          <span>{{ botonCrearTexto }}</span>
        </button>
      </div>
    </template>

    <ModalFormulario
      :open="modalOpen"
      :title="editing ? modalTitulos.editar : modalTitulos.crear"
      :fields="fields"
      :model-value="form"
      :submit-label="editing ? 'Guardar cambios' : modalTitulos.submit"
      :loading="saving"
      @update:model-value="form = $event"
      @submit="save"
      @close="modalOpen = false"
    />
  </div>
</template>

<style scoped>
.gestion-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.breadcrumb-nav {
  display: flex;
  align-items: center;
}

.breadcrumb-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  padding: 4px 0;
  color: #475569;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.15s ease;
}

.breadcrumb-link:hover {
  color: #0f766e;
}

.empresa-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 20px 22px;
  box-shadow: 0 1px 3px rgb(15 23 42 / 4%);
}

.empresa-hero__perfil {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
  flex: 1 1 420px;
}

.empresa-hero__avatar {
  width: 54px;
  height: 54px;
  border-radius: 12px;
  background: linear-gradient(135deg, #0f766e, #0d9488);
  color: #ffffff;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.empresa-hero__info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.empresa-hero__titulo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.empresa-hero__titulo h1 {
  margin: 0;
  font-size: 1.45rem;
  font-weight: 700;
  color: #0f172a;
}

.empresa-hero__meta {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  color: #64748b;
  font-size: 0.86rem;
}

.empresa-hero__meta li {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.empresa-hero__acciones {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-accion-empresa {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 38px;
  padding: 0 14px;
  border-radius: 9px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #1e293b;
  font-size: 0.87rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.btn-accion-empresa:hover {
  background: #f8fafc;
  border-color: #94a3b8;
}

.gestion-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 14px;
}

.gestion-tabs {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #f1f5f9;
  padding: 4px;
  border-radius: 10px;
  flex-wrap: wrap;
}

.gestion-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 13px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: #475569;
  font-size: 0.88rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.gestion-tab--activa {
  background: #ffffff;
  color: #0f766e;
  font-weight: 600;
  box-shadow: 0 1px 2px rgb(15 23 42 / 8%);
}

.gestion-tab__count {
  font-size: 0.78rem;
  padding: 1px 7px;
  border-radius: 999px;
  background: #e2e8f0;
  color: #334155;
  font-weight: 600;
}

.gestion-tab--activa .gestion-tab__count {
  background: #ccfbf1;
  color: #0f766e;
}

.gestion-controles {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-box__icon {
  position: absolute;
  left: 12px;
  color: #94a3b8;
  pointer-events: none;
}

.search-box__input {
  height: 40px;
  width: 240px;
  padding: 0 12px 0 36px;
  border: 1px solid #cbd5e1;
  border-radius: 9px;
  background: #ffffff;
  color: #0f172a;
  font-size: 0.9rem;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.search-box__input:focus {
  border-color: #0f766e;
  box-shadow: 0 0 0 3px rgb(15 118 110 / 12%);
}

.btn-crear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 9px;
  background: #0f766e;
  color: #ffffff;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease;
}

.btn-crear:hover {
  background: #0d625b;
}

.estado-carga {
  padding: 36px;
  text-align: center;
  color: #64748b;
  font-size: 0.95rem;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.recurso-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 18px;
  transition: box-shadow 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
}

.recurso-card:hover {
  border-color: #cbd5e1;
  box-shadow: 0 8px 20px -6px rgb(15 23 42 / 10%);
}

.recurso-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.recurso-card__head h3 {
  margin: 0;
  font-size: 1.02rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.3;
}

.recurso-card__datos {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.recurso-card__datos li {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: #475569;
  font-size: 0.87rem;
}

.recurso-card__datos li span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recurso-card__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid #f1f5f9;
}

.btn-card {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 11px;
  border-radius: 7px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #334155;
  font-size: 0.82rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.btn-card:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
}

.btn-card--desactivar {
  color: #b45309;
  border-color: #fde68a;
  background: #fffbeb;
}

.btn-card--desactivar:hover {
  background: #fef3c7;
}

.btn-card--activar {
  color: #047857;
  border-color: #a7f3d0;
  background: #ecfdf5;
}

.btn-card--activar:hover {
  background: #d1fae5;
}

.productos-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  font-size: 0.86rem;
  color: #475569;
}

.productos-pager__actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.productos-pager__page {
  font-weight: 500;
  color: #334155;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 10px;
  padding: 48px 24px;
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 14px;
}

.empty-state__icon {
  color: #94a3b8;
}

.empty-state h2 {
  margin: 0;
  font-size: 1.1rem;
  color: #1e293b;
}

.empty-state p {
  margin: 0 0 6px;
  color: #64748b;
  font-size: 0.9rem;
  max-width: 380px;
}

@media (max-width: 768px) {
  .cards-grid {
    grid-template-columns: 1fr;
  }

  .gestion-tabs {
    width: 100%;
  }

  .gestion-tab {
    flex: 1 1 auto;
    justify-content: center;
  }

  .search-box,
  .search-box__input {
    width: 100%;
  }

  .gestion-controles {
    width: 100%;
  }

  .btn-crear {
    flex: 1 1 auto;
  }
}
</style>
