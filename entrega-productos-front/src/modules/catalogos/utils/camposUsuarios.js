/** Reglas puras del módulo Usuarios. Sin Vue, sin store y sin API. */

export const ROLES_POR_DEFECTO = [
  { value: 1, label: 'admin' },
  { value: 2, label: 'bodeguero' },
  { value: 3, label: 'cliente' },
]

export const IDS_POR_DEFECTO = Object.fromEntries(
  ROLES_POR_DEFECTO.map((rol) => [rol.label, rol.value]),
)

export const DOCUMENT_OPTIONS = ['CC', 'NIT', 'CE', 'PA'].map((value) => ({ value, label: value }))

const PHONE_PATTERN = /^[0-9]{7,15}$/
const DOCUMENT_PATTERNS = { numerico: /^[0-9]+$/, alfanumerico: /^[A-Za-z0-9]+$/ }

export function rolNombreDe(row) {
  if (!row) return ''
  return typeof row.rol === 'object' ? row.rol?.nombre ?? '' : row.rol ?? ''
}

export function resolveRolId(row, roleOptions = []) {
  if (row?.rol_id !== undefined && row?.rol_id !== null && row?.rol_id !== '') {
    return Number(row.rol_id)
  }
  if (typeof row?.rol === 'object' && row?.rol?.id != null) return Number(row.rol.id)
  const nombre = rolNombreDe(row)
  return roleOptions.find((rol) => rol.label === nombre)?.value ?? IDS_POR_DEFECTO[nombre] ?? ''
}

export function normalizarUsuarioFila(usuario, roleOptions = [], empresaOpciones = []) {
  const empresaId = usuario.empresa_id ?? usuario.empresa?.id ?? ''
  const empresaNombre =
    usuario.empresa_nombre ||
    usuario.empresa?.razon_social ||
    empresaOpciones.find((item) => String(item.value) === String(empresaId))?.label ||
    ''
  return {
    ...usuario,
    rol: rolNombreDe(usuario),
    rol_id: resolveRolId(usuario, roleOptions),
    empresa_id: empresaId,
    empresa_nombre: empresaNombre || (empresaId ? `Empresa #${empresaId}` : 'Sin empresa'),
  }
}

export function camposCliente(tipoDocumento) {
  const tipo = String(tipoDocumento ?? '').toUpperCase()
  // Solo CC (o sin elegir) es numérico; NIT, CE y PA admiten letras y números.
  const esNumerico = tipo === '' || tipo === 'CC'
  return [
    {
      key: 'tipo_documento',
      label: 'Tipo de documento',
      type: 'select',
      options: DOCUMENT_OPTIONS,
    },
    {
      key: 'numero_documento',
      label: 'Número de documento',
      maxLength: 20,
      digitsOnly: esNumerico,
      lettersDigitsOnly: !esNumerico,
      pattern: esNumerico ? DOCUMENT_PATTERNS.numerico : DOCUMENT_PATTERNS.alfanumerico,
      message: esNumerico
        ? 'Solo números, sin puntos, guiones ni espacios.'
        : 'Solo letras y números, sin símbolos.',
      hint: esNumerico ? 'Solo números, sin puntos ni guiones.' : 'Letras y números, sin símbolos.',
    },
    {
      key: 'telefono',
      label: 'Teléfono',
      digitsOnly: true,
      maxLength: 15,
      pattern: PHONE_PATTERN,
      message: 'Solo dígitos: entre 7 y 15.',
      hint: 'Solo números, entre 7 y 15.',
    },
    { key: 'direccion', label: 'Dirección' },
    { key: 'ciudad', label: 'Ciudad' },
  ]
}
