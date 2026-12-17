<script setup>
import { computed } from 'vue'
import EtiquetaEstado from '../../../shared/ui/EtiquetaEstado.vue'
import { etiquetaEstado } from '../utils/formatoFacturas'

const props = defineProps({
  factura: { type: Object, required: true },
  mostrarEmpresa: { type: Boolean, default: false },
  esCliente: { type: Boolean, default: false },
})

const money = (value) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0))

const emisor = computed(() => props.factura.emisor ?? {})
const adquiriente = computed(() => props.factura.adquiriente ?? {})
const bodega = computed(() => props.factura.bodega ?? {})
const bodegaDestino = computed(() => props.factura.bodega_destino ?? null)
const esTraslado = computed(
  () => props.factura.tipo_factura === 'traslado' || Boolean(props.factura.bodega_destino_id || bodegaDestino.value?.nombre),
)
const totales = computed(() => props.factura.totales ?? {})
const trazabilidad = computed(() => props.factura.trazabilidad ?? {})
const firmaImagen = computed(() => {
  const raw =
    trazabilidad.value.firma ||
    trazabilidad.value.firma_url ||
    trazabilidad.value.firma_base64 ||
    props.factura.firma ||
    props.factura.firma_url ||
    props.factura.firma_recepcion ||
    props.factura.firma_base64 ||
    ''
  if (!raw) return ''
  if (raw.startsWith('data:') || raw.startsWith('http') || raw.startsWith('/')) return raw
  return `data:image/png;base64,${raw}`
})
const recibidoPor = computed(
  () =>
    trazabilidad.value.recibida_por ||
    trazabilidad.value.firmada_por ||
    props.factura.recibido_por_nombre ||
    '',
)
const electronica = computed(() => props.factura.validacion_electronica ?? {})
const software = computed(() => props.factura.software ?? {})
</script>

<template>
  <article v-if="factura" data-test="factura-detail" class="detail">
    <header class="detail__header">
      <div>
        <h2 data-test="detail-numero">{{ factura.numero }}</h2>
        <p>Emisión: {{ factura.fecha_emision }}</p>
        <p v-if="mostrarEmpresa && factura.empresa_nombre" data-test="detail-empresa">
          Empresa: {{ factura.empresa_nombre }}
        </p>
      </div>
      <EtiquetaEstado
        data-test="detail-estado"
        :estado="etiquetaEstado(factura.estado).toLowerCase()"
        :label="etiquetaEstado(factura.estado)"
      />
    </header>

    <div class="detail__grid">
      <section>
        <h3>Emisor</h3>
        <p>{{ emisor.razon_social }} — {{ emisor.nit }}</p>
        <p>{{ emisor.direccion }}</p>
        <p>{{ emisor.telefono }} · {{ emisor.correo }}</p>
      </section>

      <section v-if="!esTraslado">
        <h3>Cliente</h3>
        <p data-test="detail-cliente">{{ adquiriente.nombre || factura.cliente_nombre || '—' }}</p>
        <p v-if="adquiriente.numero_documento || factura.cliente_documento">
          {{ adquiriente.tipo_documento || 'Doc.' }} {{ adquiriente.numero_documento || factura.cliente_documento }}
        </p>
        <p v-if="adquiriente.direccion">{{ adquiriente.direccion }}</p>
        <p v-if="adquiriente.telefono || factura.cliente_telefono || adquiriente.correo || factura.cliente_correo">
          {{ adquiriente.telefono || factura.cliente_telefono || '' }}
          {{ (adquiriente.correo || factura.cliente_correo) ? ` · ${adquiriente.correo || factura.cliente_correo}` : '' }}
        </p>
      </section>

      <section>
        <h3>{{ esTraslado ? 'Bodega origen' : 'Bodega' }}</h3>
        <p>{{ bodega.nombre || factura.bodega_nombre || '—' }}</p>
        <p v-if="bodega.direccion">{{ bodega.direccion }}</p>
        <p v-if="bodega.correo">{{ bodega.correo }}</p>
        <p v-if="bodega.recibe_nombre">Responsable: {{ bodega.recibe_nombre }}</p>
      </section>

      <section v-if="esTraslado">
        <h3>Bodega destino</h3>
        <p data-test="detail-bodega-destino">{{ bodegaDestino?.nombre || factura.bodega_destino_nombre || '—' }}</p>
        <p v-if="bodegaDestino?.direccion">{{ bodegaDestino.direccion }}</p>
        <p v-if="bodegaDestino?.recibe_nombre">Responsable: {{ bodegaDestino.recibe_nombre }}</p>
      </section>

      <section v-if="!esTraslado">
        <h3>Pago</h3>
        <p>{{ factura.forma_pago }} · {{ factura.medio_pago }}</p>
        <p v-if="factura.fecha_vencimiento">Vence: {{ factura.fecha_vencimiento }}</p>
        <p>{{ factura.moneda }}</p>
      </section>
    </div>

    <section class="detail__section">
      <h3>Detalle de productos</h3>
      <div class="detail__scroll">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Descripción</th>
              <th>Cant.</th>
              <th>Precio</th>
              <th>Dto.</th>
              <th>IVA</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="linea in factura.detalle ?? []" :key="linea.linea" data-test="detail-linea">
              <td>{{ linea.linea }}</td>
              <td>{{ linea.descripcion }}</td>
              <td>{{ linea.cantidad }}</td>
              <td>{{ money(linea.precio_unitario) }}</td>
              <td>{{ linea.descuento_porcentaje }}%</td>
              <td>{{ linea.iva_porcentaje }}%</td>
              <td>{{ money(linea.total_linea) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="detail__section">
      <h3>Totales</h3>
      <ul class="totales">
        <li>Subtotal: {{ money(totales.subtotal) }}</li>
        <li>Descuento: {{ money(totales.total_descuento) }}</li>
        <li>Base gravable: {{ money(totales.base_gravable) }}</li>
        <li>IVA: {{ money(totales.total_iva) }}</li>
        <li><strong>Total: {{ money(totales.total) }}</strong></li>
      </ul>
    </section>

    <section v-if="factura.observaciones" class="detail__section">
      <h3>Observaciones</h3>
      <p>{{ factura.observaciones }}</p>
    </section>

    <section v-if="electronica.cufe || electronica.qr" class="detail__section">
      <h3>Validación electrónica</h3>
      <p>CUFE: {{ electronica.cufe }}</p>
      <p>Fecha: {{ electronica.fecha_validacion }}</p>
    </section>

    <section class="detail__section">
      <h3>Software</h3>
      <p>{{ software.nombre }} v{{ software.version }} — {{ software.fabricante }}</p>
    </section>

    <section data-test="trazabilidad" class="detail__section">
      <h3>Trazabilidad</h3>
      <p>Creada por: {{ trazabilidad.creada_por || '—' }}</p>
      <p v-if="esTraslado && recibidoPor">Recibida por: {{ recibidoPor }}</p>
      <p>Estado actual: {{ etiquetaEstado(factura.estado) }}</p>
      <p v-if="trazabilidad.fecha_respuesta">Fecha de confirmación / cierre: {{ trazabilidad.fecha_respuesta }}</p>
      <p v-if="trazabilidad.motivo_rechazo" data-test="motivo-rechazo">
        Motivo de rechazo: {{ trazabilidad.motivo_rechazo }}
      </p>
      <div v-if="esTraslado && firmaImagen" data-test="detail-firma" class="detail__firma">
        <p><strong>Firma de recepción:</strong></p>
        <img :src="firmaImagen" alt="Firma de recepción del traslado" />
      </div>
    </section>
  </article>
</template>

<style scoped>
.detail {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.detail__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 12px;
}

h2 {
  margin: 0;
  font-size: 1.4rem;
}

h3 {
  margin: 0 0 6px;
  font-size: 0.95rem;
  color: #374151;
}

p {
  margin: 2px 0;
  font-size: 0.9rem;
  color: #4b5563;
}

.detail__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
}

.detail__grid > section {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 14px;
}

.detail__section {
  border-top: 1px solid #e5e7eb;
  padding-top: 12px;
}

.detail__scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}

th,
td {
  text-align: left;
  padding: 6px 8px;
  border-bottom: 1px solid #e5e7eb;
}

.totales {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  font-size: 0.9rem;
}

.detail__firma img {
  max-height: 90px;
  max-width: 260px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #f9fafb;
}
</style>
