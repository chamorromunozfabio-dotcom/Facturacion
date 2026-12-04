/**
 * Utilidades compartidas para normalizar y parametrizar búsquedas de texto:
 * ignora mayúsculas/minúsculas, tildes/diacríticos, puntos, guiones y espacios extra.
 */

export function normalizarTextoBusqueda(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizarCompacto(valor) {
  return normalizarTextoBusqueda(valor).replace(/\s+/g, '')
}

function aplanadoTexto(fuente) {
  if (fuente == null) return ''
  if (Array.isArray(fuente)) return fuente.map(aplanadoTexto).filter(Boolean).join(' ')
  if (typeof fuente === 'object') return Object.values(fuente).map(aplanadoTexto).filter(Boolean).join(' ')
  return String(fuente)
}

export function coincideBusqueda(fuente, consulta) {
  const qNorm = normalizarTextoBusqueda(consulta)
  if (!qNorm) return true

  const textoCrudo = aplanadoTexto(fuente)
  const textoNorm = normalizarTextoBusqueda(textoCrudo)
  const tokens = qNorm.split(' ').filter(Boolean)
  if (tokens.every((token) => textoNorm.includes(token))) return true

  const qCompacto = qNorm.replace(/\s+/g, '')
  const textoComp = normalizarCompacto(textoCrudo)
  return Boolean(qCompacto) && textoComp.includes(qCompacto)
}
