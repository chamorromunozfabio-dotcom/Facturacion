/**
 * Plugins de Chart.js para mostrar los valores numéricos en el centro de los
 * gráficos circulares (Doughnut) y en la mitad de cada barra.
 */

function formatearNumeroCorto(valor, esMoneda = false) {
  const num = Number(valor) || 0
  const texto = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(num)
  return esMoneda ? `$${texto}` : texto
}

export const pluginValoresDoughnut = {
  id: 'valoresDoughnut',
  afterDatasetsDraw(chart) {
    if (chart?.config?.type !== 'doughnut') return
    const { ctx, chartArea } = chart
    const dataset = chart.data?.datasets?.[0]
    const meta = chart.getDatasetMeta?.(0)
    if (!ctx || !dataset || !meta?.data?.length) return

    const total = (dataset.data ?? []).reduce((acc, v) => acc + (Number(v) || 0), 0)
    if (total <= 0) return
    const esMoneda = Boolean(chart.options?.plugins?.valoresDoughnut?.moneda)

    ctx.save()
    // Total en el centro del aro
    const cx = (chartArea.left + chartArea.right) / 2
    const cy = (chartArea.top + chartArea.bottom) / 2
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#111827'
    ctx.font = esMoneda ? '700 15px system-ui, -apple-system, sans-serif' : '700 20px system-ui, -apple-system, sans-serif'
    ctx.fillText(formatearNumeroCorto(total, esMoneda), cx, cy - 8)
    ctx.fillStyle = '#6b7280'
    ctx.font = '600 11px system-ui, -apple-system, sans-serif'
    ctx.fillText(esMoneda ? 'Ventas' : 'Total', cx, cy + 12)

    // Valor numérico en la mitad de cada segmento
    meta.data.forEach((arc, index) => {
      const valor = Number(dataset.data[index] ?? 0)
      if (!valor || valor / total < 0.06) return
      const pos = arc.tooltipPosition()
      ctx.fillStyle = '#ffffff'
      ctx.font = '700 11px system-ui, -apple-system, sans-serif'
      ctx.fillText(formatearNumeroCorto(valor, esMoneda), pos.x, pos.y)
    })
    ctx.restore()
  },
}

export const pluginValoresBarras = {
  id: 'valoresBarras',
  afterDatasetsDraw(chart) {
    if (chart?.config?.type !== 'bar') return
    const { ctx } = chart
    const horizontal = chart.options?.indexAxis === 'y'
    const esMoneda = Boolean(chart.options?.plugins?.valoresBarras?.moneda)
    if (!ctx) return

    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 11px system-ui, -apple-system, sans-serif'

    ;(chart.data?.datasets ?? []).forEach((dataset, datasetIndex) => {
      const meta = chart.getDatasetMeta?.(datasetIndex)
      if (!meta || meta.hidden) return
      meta.data.forEach((bar, index) => {
        const valor = Number(dataset.data?.[index] ?? 0)
        if (!valor) return
        const props = bar.getProps?.(['x', 'y', 'base'], true)
        if (!props) return
        const texto = formatearNumeroCorto(valor, esMoneda)
        if (horizontal) {
          const ancho = Math.abs(props.x - props.base)
          const cx = ancho >= 46 ? (props.x + props.base) / 2 : props.x + 26
          ctx.fillStyle = ancho >= 46 ? '#ffffff' : '#111827'
          ctx.fillText(texto, cx, props.y)
        } else {
          const alto = Math.abs(props.base - props.y)
          const apilada = Boolean(chart.options?.scales?.y?.stacked)
          if (apilada && alto < 16) return
          const cy = apilada || alto >= 22 ? (props.y + props.base) / 2 : props.y - 10
          ctx.fillStyle = apilada || alto >= 22 ? '#ffffff' : '#111827'
          ctx.fillText(texto, props.x, cy)
        }
      })
    })
    ctx.restore()
  },
}
