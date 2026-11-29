const CAMPOS = [
  'nombre',
  'whatsapp',
  'emailContacto',
  'instagram',
  'tiktok',
  'ubicacion',
  'textoPreheader',
  'paletaSitio',
  'paletaPanel',
  'urlLogo',
  'beneficios',
]

const ICONOS_BENEFICIOS = [
  'envio',
  'cambios',
  'atencion',
  'pago',
  'estrella',
  'corazon',
  'etiqueta',
  'escudo',
]

const MAXIMO_BENEFICIOS = 8

function lanzarError(mensaje) {
  const error = new Error(mensaje)
  error.status = 400
  throw error
}

function validarTexto(datos, campo, requerido = false) {
  const valor = datos[campo]
  if (valor === null && !requerido) return null
  if (typeof valor !== 'string' || (requerido && valor.trim() === '')) {
    lanzarError(`${campo} debe ser ${requerido ? 'un texto no vacio' : 'un texto o null'}`)
  }
  return valor.trim()
}

function validarPaleta(datos, campo) {
  const paleta = datos[campo]
  if (paleta === null) return null
  if (typeof paleta !== 'object' || Array.isArray(paleta)) {
    lanzarError(`${campo} debe ser un objeto o null`)
  }
  return paleta
}

function validarUrlLogo(datos, campo) {
  const urlLogo = datos[campo]
  if (urlLogo === null || typeof urlLogo === 'string') return urlLogo
  lanzarError(`${campo} debe ser un texto o null`)
}

function validarBeneficios(datos, campo) {
  const beneficios = datos[campo]
  if (!Array.isArray(beneficios)) lanzarError(`${campo} debe ser un array`)
  if (beneficios.length > MAXIMO_BENEFICIOS) {
    lanzarError(`${campo} debe tener como maximo ${MAXIMO_BENEFICIOS} beneficios`)
  }

  const ids = []
  for (const beneficio of beneficios) {
    if (typeof beneficio !== 'object' || beneficio === null || Array.isArray(beneficio)) {
      lanzarError('Cada beneficio debe ser un objeto con id, titulo, texto e icono')
    }
    const claves = Object.keys(beneficio).sort()
    if (JSON.stringify(claves) !== JSON.stringify(['icono', 'id', 'texto', 'titulo'])) {
      lanzarError('Cada beneficio debe tener exactamente las claves id, titulo, texto e icono')
    }
    if (typeof beneficio.id !== 'string' || beneficio.id.trim() === '') {
      lanzarError('El id de cada beneficio debe ser un texto no vacio')
    }
    if (!ICONOS_BENEFICIOS.includes(beneficio.icono)) {
      lanzarError(`El icono de cada beneficio debe ser uno de: ${ICONOS_BENEFICIOS.join(', ')}`)
    }
    if (typeof beneficio.titulo !== 'string' || beneficio.titulo.trim() === '') {
      lanzarError('El titulo de cada beneficio debe ser un texto no vacio')
    }
    if (typeof beneficio.texto !== 'string' || beneficio.texto.trim() === '') {
      lanzarError('El texto de cada beneficio debe ser un texto no vacio')
    }
    ids.push(beneficio.id)
  }

  const idsUnicos = new Set(ids)
  if (idsUnicos.size !== ids.length) {
    lanzarError('Los ids de beneficios no pueden repetirse')
  }

  return beneficios.map(({ id, titulo, texto, icono }) => ({
    id,
    titulo,
    texto,
    icono,
  }))
}

export function validarConfiguracion(datos = {}) {
  if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) {
    lanzarError('El cuerpo debe ser un objeto')
  }

  const desconocidos = Object.keys(datos).filter((campo) => !CAMPOS.includes(campo))
  if (desconocidos.length > 0) lanzarError(`El campo "${desconocidos[0]}" no es editable o no existe`)

  const faltantes = CAMPOS.filter((campo) => !Object.hasOwn(datos, campo))
  if (faltantes.length > 0) lanzarError(`Faltan campos de configuracion: ${faltantes.join(', ')}`)

  return {
    nombre: validarTexto(datos, 'nombre', true),
    whatsapp: validarTexto(datos, 'whatsapp'),
    emailContacto: validarTexto(datos, 'emailContacto'),
    instagram: validarTexto(datos, 'instagram'),
    tiktok: validarTexto(datos, 'tiktok'),
    ubicacion: validarTexto(datos, 'ubicacion'),
    textoPreheader: validarTexto(datos, 'textoPreheader'),
    paletaSitio: validarPaleta(datos, 'paletaSitio'),
    paletaPanel: validarPaleta(datos, 'paletaPanel'),
    urlLogo: validarUrlLogo(datos, 'urlLogo'),
    beneficios: validarBeneficios(datos, 'beneficios'),
  }
}
