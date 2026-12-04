<script setup>
import { computed } from 'vue'

const props = defineProps({
  estado: { type: String, required: true },
  label: { type: String, default: '' },
})

const textoEstado = computed(() =>
  String(props.estado).toLowerCase() === 'entregada' ? 'pendiente' : props.estado,
)

const tooltip = computed(() =>
  String(textoEstado.value).toLowerCase() === 'pendiente'
    ? 'Pendiente de firma y confirmación de recepción por parte del cliente'
    : undefined,
)

/** Una sola definición de color para listado y detalle de facturas. */
const clases = computed(() => `status-badge status-badge--${String(textoEstado.value).toLowerCase()}`)
</script>

<template>
  <span :class="clases" :title="tooltip">
    <span class="status-badge__dot" aria-hidden="true"></span>
    <span>{{ label || textoEstado }}</span>
  </span>
</template>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: capitalize;
  background: #e5e7eb;
  color: #374151;
  white-space: nowrap;
}

.status-badge__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
}

.status-badge--emitida {
  background: #f3f4f6;
  color: #4b5563;
}

.status-badge--entregada {
  background: #fef3c7;
  color: #92400e;
}

.status-badge--firmada {
  background: #dcfce7;
  color: #166534;
}

.status-badge--rechazada {
  background: #fee2e2;
  color: #991b1b;
}

.status-badge--recibida {
  background: #dbeafe;
  color: #1e40af;
}

/* Estados del módulo Empresas. */
.status-badge--pendiente {
  background: #fef3c7;
  color: #92400e;
}

.status-badge--activa,
.status-badge--activo {
  background: #dcfce7;
  color: #166534;
}

.status-badge--inactiva,
.status-badge--inactivo {
  background: #fee2e2;
  color: #991b1b;
}

.status-badge--suspendida {
  background: #ede9fe;
  color: #5b21b6;
}
</style>
