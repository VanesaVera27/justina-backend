const VALORES_ESTADO = ['activo', 'inactivo']

function lanzarError(status, mensaje) {
  const error = new Error(mensaje)
  error.status = status
  throw error
}

function validarCategoriaId(categoriaId) {
  if (categoriaId === null) return null
  if (typeof categoriaId === 'string' && /^[1-9]\d*$/.test(categoriaId)) return categoriaId
  if (Number.isInteger(categoriaId) && categoriaId > 0) return String(categoriaId)
  lanzarError(400, 'categoriaId debe ser un id positivo o null')
}

function validarImagenPorOpcion(imagenPorOpcion) {
  if (imagenPorOpcion === null) return null
  if (
    typeof imagenPorOpcion !== 'object' ||
    Array.isArray(imagenPorOpcion)
  ) {
    lanzarError(400, 'imagenPorOpcion debe ser un objeto o null')
  }

  const camposDesconocidos = Object.keys(imagenPorOpcion).filter(
    (campo) => !['atributo', 'valores'].includes(campo),
  )
  if (camposDesconocidos.length > 0) {
    lanzarError(400, `Campo no permitido en imagenPorOpcion: "${camposDesconocidos[0]}"`)
  }

  const { atributo, valores } = imagenPorOpcion
  if (
    typeof atributo !== 'string' ||
    atributo.trim() === '' ||
    atributo.trim().length > 100
  ) {
    lanzarError(400, 'imagenPorOpcion.atributo debe ser un string de hasta 100 caracteres')
  }
  if (!Array.isArray(valores)) {
    lanzarError(400, 'imagenPorOpcion.valores debe ser un array')
  }

  const valoresVistos = new Set()
  const valoresValidados = valores.map((item, indice) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      lanzarError(400, `imagenPorOpcion.valores[${indice}] debe ser un objeto`)
    }

    const camposItemDesconocidos = Object.keys(item).filter(
      (campo) => !['valor', 'url'].includes(campo),
    )
    if (camposItemDesconocidos.length > 0) {
      lanzarError(
        400,
        `Campo no permitido en imagenPorOpcion.valores[${indice}]: "${camposItemDesconocidos[0]}"`,
      )
    }

    if (
      typeof item.valor !== 'string' ||
      item.valor.trim() === '' ||
      item.valor.trim().length > 100
    ) {
      lanzarError(400, `imagenPorOpcion.valores[${indice}].valor debe tener entre 1 y 100 caracteres`)
    }
    if (
      typeof item.url !== 'string' ||
      item.url.trim() === '' ||
      item.url.trim().length > 500
    ) {
      lanzarError(400, `imagenPorOpcion.valores[${indice}].url debe tener entre 1 y 500 caracteres`)
    }

    const valor = item.valor.trim()
    const claveValor = valor.toLocaleLowerCase('es')
    if (valoresVistos.has(claveValor)) {
      lanzarError(400, `El valor "${valor}" esta repetido en imagenPorOpcion`)
    }
    valoresVistos.add(claveValor)
    return { valor, url: item.url.trim() }
  })

  return { atributo: atributo.trim(), valores: valoresValidados }
}

// El precio es derivado de las variantes; las fotos por combinacion viven en
// ellas, mientras la portada y las imágenes por opción pertenecen al producto.
// Dominio puro: valida y arma el dato de dominio.
export function crearProducto(datos = {}) {
  const { nombre, descripcion = null, marca = null, estado = 'activo', categoriaId = null, fotoPortadaUrl, imagenPorOpcion = null, esDestacado = false } = datos

  if (typeof nombre !== 'string' || nombre.trim() === '') {
    lanzarError(400, 'El nombre es obligatorio')
  }

  if (
    typeof fotoPortadaUrl !== 'string' ||
    fotoPortadaUrl.trim() === '' ||
    fotoPortadaUrl.trim().length > 500
  ) {
    lanzarError(400, 'La fotoPortadaUrl es obligatoria y debe tener hasta 500 caracteres')
  }

  if (descripcion !== null && typeof descripcion !== 'string') {
    lanzarError(400, 'La descripcion debe ser un string o null')
  }

  if (marca !== null && typeof marca !== 'string') {
    lanzarError(400, 'La marca debe ser un string o null')
  }

  if (!VALORES_ESTADO.includes(estado)) {
    lanzarError(400, 'El estado debe ser "activo" o "inactivo"')
  }

  if (typeof esDestacado !== 'boolean') {
    lanzarError(400, 'esDestacado debe ser booleano')
  }

  const ahora = new Date().toISOString()

  return {
    id: null,
    nombre: nombre.trim(),
    descripcion,
    marca: typeof marca === 'string' && marca.trim() !== '' ? marca.trim() : null,
    categoriaId: validarCategoriaId(categoriaId),
    fotoPortadaUrl: fotoPortadaUrl.trim(),
    imagenPorOpcion: validarImagenPorOpcion(imagenPorOpcion),
    esDestacado,
    estado,
    variantes: [],
    creadoEn: ahora,
    actualizadoEn: ahora,
  }
}

export function conVariantes(producto) {
  return { ...producto, variantes: Array.isArray(producto.variantes) ? producto.variantes : [] }
}

export function validarVariante(datos = {}) {
  const { sku, stock = 0, precioUnitario, atributos = [], fotos = [] } = datos

  if (typeof sku !== 'string' || sku.trim() === '') {
    lanzarError(400, 'El sku es obligatorio')
  }

  if (!Number.isInteger(stock) || stock < 0) {
    lanzarError(400, 'El stock debe ser un entero mayor o igual a 0')
  }

  if (typeof precioUnitario !== 'number' || !Number.isFinite(precioUnitario) || precioUnitario <= 0) {
    lanzarError(400, 'El precioUnitario debe ser un número mayor a 0')
  }

  if (
    !Array.isArray(atributos) ||
    atributos.some((atributo) => (
      typeof atributo !== 'object' ||
      atributo === null ||
      Array.isArray(atributo) ||
      typeof atributo.nombre !== 'string' ||
      atributo.nombre.trim() === '' ||
      typeof atributo.valor !== 'string' ||
      atributo.valor.trim() === ''
    ))
  ) {
    lanzarError(400, 'Los atributos deben ser un array de elementos { nombre, valor } con strings')
  }

  if (!Array.isArray(fotos)) {
    lanzarError(400, 'Las fotos deben ser un array')
  }

  const fotosValidadas = fotos.map((foto) => {
    if (typeof foto !== 'object' || foto === null || Array.isArray(foto)) {
      lanzarError(400, 'Cada foto debe incluir una url o un nombre de archivo')
    }

    const referencias = ['url', 'nombre'].filter((campo) => campo in foto)
    if (referencias.length !== 1) {
      lanzarError(400, 'Cada foto debe incluir exactamente una url o un nombre de archivo')
    }

    const referencia = referencias[0]
    if (typeof foto[referencia] !== 'string' || foto[referencia].trim() === '') {
      lanzarError(400, `El campo "${referencia}" de cada foto debe ser un string no vacio`)
    }

    if (
      referencia === 'nombre' &&
      (
        foto.nombre.trim() === '.' ||
        foto.nombre.trim() === '..' ||
        foto.nombre.includes('/') ||
        foto.nombre.includes('\\') ||
        foto.nombre.includes('\0')
      )
    ) {
      lanzarError(400, 'El nombre de la imagen debe ser un nombre de archivo, sin rutas')
    }

    return {
      [referencia]: foto[referencia].trim(),
      esPrincipal: typeof foto.esPrincipal === 'boolean' ? foto.esPrincipal : false,
    }
  })

  return {
    sku: sku.trim(),
    stock,
    precioUnitario,
    atributos: atributos.map((atributo) => ({ nombre: atributo.nombre.trim(), valor: atributo.valor.trim() })),
    fotos: fotosValidadas,
  }
}

// Galeria final de fotos de una variante en PATCH: cada elemento referencia
// una foto existente ({ url }) o un archivo nuevo ({ archivo: indice base 0 }).
export function validarGaleriaFotos(fotos, urlsExistentes, cantidadArchivos) {
  if (!Array.isArray(fotos)) {
    lanzarError(400, 'Las fotos deben ser un array')
  }

  if (fotos.length === 0) return []

  const urlsValidas = new Set(urlsExistentes)
  const referenciasUsadas = new Set()
  let cantidadPrincipales = 0

  const normalizadas = fotos.map((foto, posicion) => {
    if (typeof foto !== 'object' || foto === null || Array.isArray(foto)) {
      lanzarError(400, `La foto ${posicion} debe ser un objeto con url o archivo`)
    }

    const camposDesconocidos = Object.keys(foto).filter((campo) => !['url', 'archivo', 'esPrincipal'].includes(campo))
    if (camposDesconocidos.length > 0) {
      lanzarError(400, `La foto ${posicion} tiene un campo no permitido: "${camposDesconocidos[0]}"`)
    }

    const tieneUrl = Object.hasOwn(foto, 'url')
    const tieneArchivo = Object.hasOwn(foto, 'archivo')
    if (tieneUrl === tieneArchivo) {
      lanzarError(400, `La foto ${posicion} debe incluir exactamente una referencia: url o archivo`)
    }

    if (Object.hasOwn(foto, 'esPrincipal') && typeof foto.esPrincipal !== 'boolean') {
      lanzarError(400, `esPrincipal de la foto ${posicion} debe ser booleano`)
    }

    let normalizada
    let referencia
    if (tieneUrl) {
      if (typeof foto.url !== 'string' || foto.url.trim() === '') {
        lanzarError(400, `La url de la foto ${posicion} debe ser un string no vacio`)
      }
      const url = foto.url.trim()
      if (!urlsValidas.has(url)) {
        lanzarError(400, `La foto ${posicion} no pertenece a la variante`)
      }
      referencia = `url:${url}`
      normalizada = { url, esPrincipal: foto.esPrincipal === true }
    } else {
      if (!Number.isInteger(foto.archivo) || foto.archivo < 0 || foto.archivo >= cantidadArchivos) {
        lanzarError(400, `El indice de archivo de la foto ${posicion} esta fuera de rango`)
      }
      referencia = `archivo:${foto.archivo}`
      normalizada = { archivo: foto.archivo, esPrincipal: foto.esPrincipal === true }
    }

    if (referenciasUsadas.has(referencia)) {
      lanzarError(400, `La foto ${posicion} esta repetida`)
    }
    referenciasUsadas.add(referencia)

    if (normalizada.esPrincipal) cantidadPrincipales += 1
    return normalizada
  })

  if (cantidadPrincipales > 1) {
    lanzarError(400, 'Solo una foto puede ser principal')
  }

  if (cantidadPrincipales === 0) {
    normalizadas[0].esPrincipal = true
  }

  return normalizadas
}

const CAMPOS_EDITABLES = new Set([
  'nombre',
  'descripcion',
  'marca',
  'estado',
  'categoriaId',
  'fotoPortadaUrl',
  'imagenPorOpcion',
  'esDestacado',
])

export function editarProducto(producto, cambios = {}) {
  if (typeof cambios !== 'object' || cambios === null || Array.isArray(cambios)) {
    lanzarError(400, 'El cuerpo debe ser un objeto con los campos a editar')
  }

  for (const campo of Object.keys(cambios)) {
    if (!CAMPOS_EDITABLES.has(campo)) {
      lanzarError(400, `El campo "${campo}" no es editable o no existe`)
    }
  }

  const editado = { ...producto }

  if ('nombre' in cambios) {
    if (typeof cambios.nombre !== 'string' || cambios.nombre.trim() === '') {
      lanzarError(400, 'El nombre es obligatorio')
    }
    editado.nombre = cambios.nombre.trim()
  }

  if ('descripcion' in cambios) {
    if (cambios.descripcion !== null && typeof cambios.descripcion !== 'string') {
      lanzarError(400, 'La descripcion debe ser un string o null')
    }
    editado.descripcion = cambios.descripcion
  }

  if ('marca' in cambios) {
    if (cambios.marca !== null && typeof cambios.marca !== 'string') {
      lanzarError(400, 'La marca debe ser un string o null')
    }
    editado.marca = typeof cambios.marca === 'string' && cambios.marca.trim() !== '' ? cambios.marca.trim() : null
  }

  if ('estado' in cambios) {
    if (!VALORES_ESTADO.includes(cambios.estado)) {
      lanzarError(400, 'El estado debe ser "activo" o "inactivo"')
    }
    editado.estado = cambios.estado
  }

  if ('categoriaId' in cambios) {
    editado.categoriaId = validarCategoriaId(cambios.categoriaId)
  }

  if ('fotoPortadaUrl' in cambios) {
    if (
      typeof cambios.fotoPortadaUrl !== 'string' ||
      cambios.fotoPortadaUrl.trim() === '' ||
      cambios.fotoPortadaUrl.trim().length > 500
    ) {
      lanzarError(400, 'La fotoPortadaUrl es obligatoria y debe tener hasta 500 caracteres')
    }
    editado.fotoPortadaUrl = cambios.fotoPortadaUrl.trim()
  }

  if ('imagenPorOpcion' in cambios) {
    editado.imagenPorOpcion = validarImagenPorOpcion(cambios.imagenPorOpcion)
  }

  if ('esDestacado' in cambios) {
    if (typeof cambios.esDestacado !== 'boolean') {
      lanzarError(400, 'esDestacado debe ser booleano')
    }
    editado.esDestacado = cambios.esDestacado
  }

  editado.actualizadoEn = new Date().toISOString()

  return editado
}
