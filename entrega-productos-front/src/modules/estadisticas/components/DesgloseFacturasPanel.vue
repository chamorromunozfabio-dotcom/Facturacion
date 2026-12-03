<script setup>
import { computed } from 'vue'
import { FileText } from '@lucide/vue'
import { formatearValor } from '../utils/formatoEstadisticas'
import BarrasPorEstado from './BarrasPorEstado.vue'
import GraficoTortaEstados from './GraficoTortaEstados.vue'

const props = defineProps({
  rol: { type: String, required: true },
  resumen: { type: Object, required: true },
})

const DEFINICION_ESTADOS = [
  { key: 'emitida', label: 'Emitida', nota: 'Registrada y lista para salir a entrega' },
  { key: 'pendiente', label: 'Pendiente', nota: 'Pendiente de firma y confirmación de recepción por parte del cliente' },
  { key: 'firmada', label: 'Firmada', nota: 'Aceptada y firmada por el cliente' },
  { key: 'recibida', label: 'Recibida', nota: 'Ciclo completado y confirmado en bodega' },
  { key: 'rechazada', label: 'Rechazada', nota: 'Devuelta o rechazada por el cliente' },
]

const filasEstados = computed(() => {
  const fuente = props.resumen.estados_facturas ?? {}
  const conteos = DEFINICION_ESTADOS.map((item) => ({
    ...item,
    cantidad:
      item.key === 'pendiente'
        ? Number(fuente.pendiente ?? fuente.entregada ?? 0)
        : Number(fuente[item.key] ?? 0),
  }))
  const total = conteos.reduce((acc, item) => acc + item.cantidad, 0) || 1
  return conteos.map((item) => ({
    ...item,
    porcentaje: Number(((item.cantidad / total) * 100).toFixed(1)),
  }))
})

const totalFacturas = computed(() =>
  filasEstados.value.reduce((acc, item) => acc + item.cantidad, 0),
)

const facturacion = computed(() => {
  const f = props.resumen.facturacion
  return {
    cantidad: Number(f?.cantidad ?? totalFacturas.value),
    facturado: Number(f?.facturado ?? 0),
    por_facturar: Number(f?.por_facturar ?? 0),
    rechazado: Number(f?.rechazado ?? 0),
  }
})

const datosFacturacion = computed(() => [
  { etiqueta: 'Facturado', valor: facturacion.value.facturado },
  { etiqueta: 'Por facturar', valor: facturacion.value.por_facturar },
  { etiqueta: 'Rechazado', valor: facturacion.value.rechazado },
])
</script>

<template>
  <div class="desglose-facturas" data-test="desglose-facturas">
    <div class="desglose-grid">
      <GraficoTortaEstados
        :estados="resumen.estados_facturas"
        titulo="Distribución por estado"
      />
      <section class="panel panel-facturacion" data-test="panel-facturacion">
        <header class="panel-head">
          <h2>Facturación en la plataforma</h2>
          <small class="num">Cantidad: {{ formatearValor(facturacion.cantidad) }}</small>
        </header>
        <div class="facturacion-kpis">
          <div class="fac-kpi">
            <span>Facturado (completadas)</span>
            <strong class="num">{{ formatearValor(facturacion.facturado, '', 'moneda') }}</strong>
          </div>
          <div class="fac-kpi">
            <span>Por facturar (emitidas + pendientes)</span>
            <strong class="num">{{ formatearValor(facturacion.por_facturar, '', 'moneda') }}</strong>
          </div>
        </div>
        <BarrasPorEstado
          :datos="datosFacturacion"
          :moneda="true"
        />
      </section>
    </div>

    <section class="panel">
      <header class="panel-head">
        <h2><FileText :size="18" aria-hidden="true" /> Detalle por estado</h2>
        <small class="num">Total analizado: {{ formatearValor(totalFacturas) }}</small>
      </header>

      <div class="tabla-wrap">
        <table>
          <thead>
            <tr>
              <th>Estado</th>
              <th>Descripción</th>
              <th class="num">Cantidad</th>
              <th class="num">Participación</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="fila in filasEstados" :key="fila.key">
              <td><strong>{{ fila.label }}</strong></td>
              <td><small>{{ fila.nota }}</small></td>
              <td class="num">{{ formatearValor(fila.cantidad) }}</td>
              <td class="num">{{ fila.porcentaje }}%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="rol === 'admin' && resumen.ranking_empresas?.length" class="panel" data-test="desglose-admin-empresas">
      <h2>Facturas por empresa</h2>
      <div class="tabla-wrap">
        <table>
          <thead>
            <tr>
              <th>Empresa</th>
              <th class="num">Bodegas</th>
              <th class="num">Completadas</th>
              <th class="num">Totales</th>
              <th class="num">Efectividad</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="emp in resumen.ranking_empresas" :key="emp.id">
              <td><strong>{{ emp.razon_social }}</strong></td>
              <td class="num">{{ emp.bodegas }}</td>
              <td class="num">{{ emp.completadas ?? 0 }}</td>
              <td class="num">{{ emp.facturas }}</td>
              <td class="num">{{ emp.efectividad }}%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-else-if="rol === 'empresa' && resumen.sucursales?.length" class="panel" data-test="desglose-empresa-bodegas">
      <h2>Facturas por bodega</h2>
      <div class="tabla-wrap">
        <table>
          <thead>
            <tr>
              <th>Bodega</th>
              <th>Responsable</th>
              <th class="num">Emitidas</th>
              <th class="num">Completadas</th>
              <th class="num">Rechazadas</th>
              <th class="num">Efectividad</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="suc in resumen.sucursales" :key="suc.id ?? suc.nombre">
              <td><strong>{{ suc.nombre }}</strong></td>
              <td>{{ suc.bodeguero || 'Sin asignar' }}</td>
              <td class="num">{{ suc.emitidas }}</td>
              <td class="num">{{ suc.completadas }}</td>
              <td class="num">{{ suc.rechazadas }}</td>
              <td class="num">{{ suc.efectividad }}%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-else-if="rol === 'cliente' && resumen.proveedores?.length" class="panel" data-test="desglose-cliente-proveedores">
      <h2>Facturas por empresa proveedora</h2>
      <div class="tabla-wrap">
        <table>
          <thead>
            <tr>
              <th>Empresa</th>
              <th class="num">Total pedidos</th>
              <th class="num">Aceptadas</th>
              <th class="num">Rechazadas</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="prov in resumen.proveedores" :key="prov.id ?? prov.razon_social">
              <td><strong>{{ prov.razon_social }}</strong></td>
              <td class="num">{{ prov.total_pedidos }}</td>
              <td class="num">{{ prov.aceptadas }}</td>
              <td class="num">{{ prov.rechazadas }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.desglose-facturas {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.desglose-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.panel {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
}
.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
h2 {
  margin: 0 0 12px;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}
.panel-head h2 {
  margin: 0;
}
.tabla-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
}
th,
td {
  text-align: left;
  padding: 10px 8px;
  border-bottom: 1px solid #f3f4f6;
}
th {
  color: #6b7280;
  font-size: 0.8rem;
  font-weight: 600;
}
td small {
  color: #6b7280;
}
.num {
  font-variant-numeric: tabular-nums;
}
.panel-facturacion {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.facturacion-kpis {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.fac-kpi {
  background: #f9fafb;
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.fac-kpi span {
  font-size: 0.78rem;
  color: #6b7280;
}
.fac-kpi strong {
  font-size: 1.05rem;
  color: #111827;
}
@media (max-width: 780px) {
  .desglose-grid {
    grid-template-columns: 1fr;
  }
}
</style>
