# HTTP — convención de la API

> Cómo se diseñan las rutas, las respuestas y los errores. Es una convención
> transversal: aplica a todo endpoint, no a una capa concreta.
> La forma de organizar el código está en `docs/estructura.md`.

## 1. Rutas

- Sustantivos en **plural**, `kebab-case` y español ASCII: `/productos`,
  `/carritos`, `/lineas-carrito`.
- Sin verbos en la URL: `/productos`, no `/listarProductos`.
- Sin prefijo `/api` ni versionado hasta que una tarea lo pida.
- El archivo de rutas se llama `<recurso>Routes.js` y vive en
  `src/routes/`. El router principal (`src/routes/index.js`) monta cada
  recurso.

## 2. Métodos y códigos de estado

| Caso                          | Método             | Status | Cuerpo                         |
|-------------------------------|--------------------|--------|--------------------------------|
| Listar una colección          | `GET /recurso`     | `200`  | array JSON                     |
| Obtener un recurso            | `GET /recurso/:id` | `200`  | objeto JSON                    |
| Crear                         | `POST /recurso`    | `201`  | objeto creado                  |
| Reemplazar / actualizar       | `PUT` / `PATCH`    | `200`  | objeto actualizado             |
| Eliminar                      | `DELETE`           | `204`  | sin cuerpo                     |
| Error de validación           | cualquiera         | `400`  | objeto de error                |
| Recurso o ruta inexistente    | cualquiera         | `404`  | objeto de error                |
| Conflicto                     | cualquiera         | `409`  | objeto de error                |
| Error interno                 | cualquiera         | `500`  | objeto de error genérico       |

Reglas duras:

- Un `200` **nunca** lleva un error adentro.
- Un `500` **nunca** expone stack, SQL ni detalles internos.
- `204` no lleva body.

## 3. JSON

- `Content-Type: application/json; charset=utf-8`.
- Campos en `camelCase` español ASCII: `nombre`, `precioUnitario`,
  `creadoEn`.
- Fechas en ISO 8601 UTC: `new Date().toISOString()`.
- IDs como `string` estable. No exponer números autoincrementales internos.
- Booleanos reales (`true`/`false`), no `"true"`/`"false"`.
- Las colecciones se devuelven como array. No envolver en `{ "datos": [] }`
  salvo que una tarea pida paginación.
- No devolver `undefined`. Usar `null` solo si el contrato lo define.

## 4. Errores

Forma mínima:

```json
{ "error": "mensaje concreto" }
```

Casos especiales:

- Ruta inexistente: `{ "error": "Ruta no encontrada", "ruta": "/lo-que-sea" }`.
- JSON inválido: `{ "error": "JSON invalido" }`.
- Error interno: `{ "error": "Error interno del servidor" }`.

El único responsable de traducir errores a HTTP es el middleware central
`manejadorErrores.js` (en `src/middlewares/`, cuando exista). Dominio y
servicios lanzan `Error` con `status` cuando corresponde; no construyen
respuestas.

## 5. Validación

- La validación de negocio vive en `src/domain/` y `src/services/`.
- El controlador solo lee `req.params`, `req.query` o `req.body` y llama al
  servicio. No decide reglas de negocio.
- Si falta un campo obligatorio o tiene un tipo inválido, el servicio lanza un
  error con `status = 400`.
- Nunca se confía en los datos del cliente.

## 6. Persistencia

- Todo acceso a datos pasa por `src/repositories/`.
- Por defecto, los repositorios son en memoria hasta que una tarea pida una
  base de datos.
- Los controladores no importan repositorios: siempre pasan por un servicio.

## 7. Categorías y productos

- `GET /categorias` devuelve un array de `{ id, nombre, esDestacada }`.
- `POST /categorias` recibe `nombre` y `esDestacada` y responde `201` con la
  categoría creada.
- `PATCH /categorias/:id` acepta cambios parciales de `nombre` y
  `esDestacada`; `DELETE /categorias/:id` responde `204` si la categoría no
  tiene productos asociados, `404` si no existe o `409` con `{ "error": "..." }`
  si todavía tiene productos. No se borran ni desasocian productos en cascada.
- Los productos exponen `categoriaId` como ID string o `null`. Al crear y
  editar se acepta una categoría existente o `null`; el borrado de una
  categoría exige reasignar esos productos o establecer su `categoriaId` a
  `null` antes de eliminarla.
- Los productos exponen `esDestacado` como booleano real, con default `false`.
  `POST /productos` lo acepta opcionalmente y `PATCH /productos/:id` acepta
  `true` o `false`; cualquier otro tipo responde `400` con `{ "error": "..." }`.
- Los productos exponen `fotoPortadaUrl` como la URL de una imagen propia del
  producto. `POST /productos` la requiere como string no vacío de hasta 500
  caracteres; normalmente se obtiene primero desde `POST /imagenes`.
  `PATCH /productos/:id` acepta una URL nueva con el mismo límite, pero no
  permite enviar `null` ni un string vacío. La portada es independiente de las
  galerías de variantes y no cambia al agregar, quitar o reemplazar sus fotos.
- Los productos exponen `imagenPorOpcion` como un objeto o `null`, separado de
  la portada y de las galerías de variantes. El objeto tiene la forma
  `{ "atributo": "Color", "valores": [{ "valor": "Crema", "url": "/uploads/crema.png" }] }`.
  Cada valor puede tener como máximo una imagen; no es necesario repetirla en
  cada SKU/talle. Los valores sin imagen se omiten. `POST /productos` acepta el
  campo opcionalmente y `PATCH /productos/:id` permite reemplazarlo o borrarlo
  enviando `null`. Los nombres de valor se validan sin duplicados y las URL
  deben ser strings no vacíos de hasta 500 caracteres.
- `DELETE /productos/:id` es una baja lógica: marca el producto como
  `inactivo` y responde `204`; no lo elimina de la base. Responde `404` si no
  existe.
- `DELETE /productos/:productoId/variantes/:varianteId` elimina la variante
  indicada y sus datos dependientes (atributos e imágenes) con respuesta
  `204`; responde `404` si el producto o la variante de ese producto no existe.
- Las variantes de los productos incluyen sus arrays `atributos` y `fotos`.

## 8. Imágenes

- `POST /imagenes` recibe `multipart/form-data` con el campo `archivo` y
  responde `201` con `{ "nombre": "<nombre-original>", "url": "/uploads/<nombre-original>" }`.
- Se aceptan PNG, JPEG, GIF, WebP y AVIF de hasta 10 MB. Los archivos quedan
  disponibles en la carpeta local `uploads/`, servidos desde esa URL en el
  mismo servidor. El frontend debe resolver la URL relativa contra el origen
  del backend si frontend y API están en hosts o puertos distintos. La extensión
  del nombre debe coincidir con el contenido.
  Los nombres deben ser únicos: si ya existe un archivo con ese nombre,
  responde `409` y no lo sobrescribe.
- `POST /productos/:id/variantes` y
  `PATCH /productos/:productoId/variantes/:varianteId` reciben
  `multipart/form-data`: campos `sku`, `stock`, `precioUnitario` y
  `atributos` (array JSON serializado), y archivos opcionales repetidos bajo
  `fotos`. Ambas operaciones aceptan variantes sin fotos.
  Cada imagen puede pesar hasta 10 MB; se admiten hasta 10 archivos
  por solicitud y tipos PNG, JPEG, GIF, WebP y AVIF, validados también por su
  firma binaria.
- Las imágenes de variantes se guardan bajo `uploads/productos/` con nombres
  UUID generados por el servidor. La base guarda solo su URL y el indicador
  `esPrincipal`; la primera imagen enviada queda como principal. Las URLs
  `/uploads/productos/<nombre>` sirven directamente al frontend.
- `PATCH /productos/:productoId/variantes/:varianteId` acepta un campo `fotos`
  con la **galería final y ordenada** de la variante, como array JSON en
  requests JSON o como texto JSON en `multipart/form-data`. Cada elemento
  incluye exactamente una referencia más `esPrincipal` opcional:
  - `{ "url": "<url existente>", "esPrincipal": true|false }` conserva una foto
    que ya pertenece a esa variante.
  - `{ "archivo": <índice base 0>, "esPrincipal": true|false }` referencia un
    archivo nuevo subido en la misma request bajo el campo multipart `fotos`.
    El primer archivo subido es el índice `0`.
- Validaciones de la galería (todas responden `400` con `{ "error": "..." }`):
  una `url` que no pertenece a la variante, un `archivo` que no es entero o
  está fuera de rango, referencias duplicadas (misma `url` o mismo índice),
  un elemento con `url` y `archivo` a la vez (o ninguno), `esPrincipal` que no
  sea booleano y más de un `esPrincipal: true`.
- La galería se persiste exactamente como se envía, en ese orden: se borran las
  fotos no incluidas y se descartan los archivos subidos que no fueron
  referenciados. Como máximo una foto queda como principal; si la lista no
  está vacía y ninguna lo marca, la primera queda principal. `fotos: []` es
  válido y elimina todas las fotos de la variante sin afectar la portada del
  producto.
- Sin el campo `fotos`, el `PATCH` conserva el comportamiento anterior: si no
  se envían archivos se conservan las fotos actuales; si se envía uno o más
  archivos, se reemplaza el conjunto por los archivos enviados en orden.
- La carga anterior por nombre en JSON sigue admitida por compatibilidad para
  crear variantes; los nuevos flujos del panel deben enviar archivos
  multipart. Los campos `stock` y `precioUnitario` se reciben como texto
  multipart y se validan como números.

## 9. Configuración de la tienda

- `GET /configuracion` devuelve un objeto con `nombre`, `whatsapp`,
  `emailContacto`, `instagram`, `tiktok`, `ubicacion`, `textoPreheader`,
  `paletaSitio`, `paletaPanel`, `urlLogo` y `beneficios`. Los campos sin valor
  persistido son `null`; las paletas son objetos JSON o `null`. `urlLogo` es la
  URL relativa del logo (`string`) o `null`, y se devuelve tal cual se guardó,
  sin normalizarla ni resolverla. `beneficios` es un array de objetos
  `{ "id", "titulo", "texto", "icono" }` y devuelve `[]` cuando la tienda nunca guardó
  beneficios.
- `PUT /configuracion` reemplaza esos once campos (todos obligatorios) y
  responde `200` con la configuración guardada. `nombre` es texto no vacío;
  `whatsapp`, `emailContacto`, `instagram`, `tiktok`, `ubicacion` y
  `textoPreheader` aceptan texto o `null`; las paletas aceptan un objeto JSON o
  `null`. `urlLogo` acepta un `string` o `null`: `null` quita el logo y
  cualquier cadena se guarda y devuelve tal cual la envió el frontend (por
  ejemplo `/imagenes/logo-abc.png`), sin validar formato de URL. `beneficios`
  es obligatorio y debe ser un array de cero a ocho objetos con las
  claves `id`, `titulo`, `texto` e `icono`; los ids deben ser strings no vacíos
  y únicos, y se respeta el orden enviado por el frontend. `icono` debe ser
  una de las claves `envio`, `cambios`, `atencion`, `pago`, `estrella`,
  `corazon`, `etiqueta` o `escudo`. `titulo` y `texto` deben ser strings no vacíos
  incluso después de recortarlos; los valores se guardan y devuelven tal cual
  se enviaron, sin recortarlos ni reescribirlos. Cualquier incumplimiento
  responde `400` con `{ "error": "..." }`. No se admiten campos adicionales.
- La configuración se guarda en `configuracion_web` para el primer usuario con
  rol `Administrador`, con `url_logo` como clave del logo y `beneficios` como
  clave del array de beneficios persistido como un único valor JSON, igual que
  las paletas. Se requiere al menos uno para leer o guardar.

## 10. Banners

- `GET /banners` devuelve un array de objetos con `id` string, `titulo`,
  `subtitulo`, `descripcion`, `urlImagen`, `linkReferencia`, `estaActivo` y
  `fecha` ISO 8601 UTC.
- `POST /banners` recibe `titulo` y `urlImagen` obligatorios; `subtitulo`,
  `descripcion` y `linkReferencia` aceptan texto o `null`; `estaActivo` es
  booleano y por defecto `true`. Responde `201` con el banner creado.
- `PATCH /banners/:id` actualiza parcialmente esos campos y devuelve el banner
  actualizado. `titulo` y `urlImagen`, cuando se envían, no pueden ser vacíos;
  los campos opcionales pueden enviarse como `null`.
- `DELETE /banners/:id` responde `204` sin cuerpo. Los ids inválidos responden
  `400` y los banners inexistentes `404`.

## 11. Usuarios

- `GET /usuarios` devuelve un array de usuarios; `GET /usuarios/:id` devuelve
  un usuario. Los campos públicos son `id` (string), `nombre`, `apellido`,
  `email`, `emailVerificado`, `idRol` (string), `fechaCreacion` (ISO 8601),
  `dni`, `telefono` y `activo`. `fechaCreacion` puede ser `null` si el dato
  heredado no está cargado.
- `POST /usuarios` recibe `nombre`, `apellido`, `email`, `contrasena` e
  `idRol` obligatorios. `emailVerificado` es booleano y por defecto `false`,
  `dni`/`telefono` aceptan texto o `null`, y `activo` es booleano y por defecto
  `true`. `contrasena` se guarda con scrypt; ni el hash ni la contraseña se
  devuelven en respuestas.
- `PATCH /usuarios/:id` acepta cualquier subconjunto de los campos editables
  de creación, incluida `contrasena`; `id` y `fechaCreacion` son de solo
  lectura. No se aceptan campos desconocidos.
- `DELETE /usuarios/:id` responde `204` sin cuerpo. Si el usuario tiene
  pedidos, responde `409` para conservar el historial; otros datos que impidan
  la eliminación también producen `409`.
- Los ids inválidos responden `400`, los usuarios inexistentes `404`, el email
  duplicado `409` y un `idRol` inexistente `400`.

## 12. Direcciones de usuarios

- `GET /usuarios/:usuarioId/direcciones` devuelve las direcciones asociadas
  solamente a ese usuario. Cada objeto contiene `id` string, `calle`, `numero`,
  `localidad`, `codigoPostal`, `provincia`, `pais`, `dpto` (`string` o `null`)
  y `esPrincipal` (booleano).
- `POST /usuarios/:usuarioId/direcciones` recibe calle, número, localidad,
  código postal, provincia y país obligatorios; `dpto` acepta texto o `null`
  y `esPrincipal` es opcional, por defecto `false`. Responde `201`.
- `PATCH /usuarios/:usuarioId/direcciones/:direccionId` actualiza parcialmente
  esos campos y devuelve la dirección actualizada. Al marcar una dirección
  como principal, las demás del usuario dejan de serlo; puede haber cero o una
  principal. Si la dirección está compartida, los cambios de sus datos crean
  una copia para el usuario y conservan intactas las otras asociaciones.
- `DELETE /usuarios/:usuarioId/direcciones/:direccionId` desasocia la
  dirección y responde `204`. La fila se elimina solo cuando ya no está
  asociada a ningún usuario ni referenciada por un pedido.
- Los ids inválidos responden `400`; usuario inexistente o dirección no
  asociada a ese usuario responden `404`.

## 13. Pedidos de usuarios

- `GET /usuarios/:usuarioId/pedidos` devuelve un array ordenado por fecha
  descendente. Cada pedido incluye `id`, `estado`, `direccionId` string o
  `null`, `direccionSnapshot`, `subtotal`, `descuento`, `costoEnvio`, `total`,
  `fecha` ISO 8601 o `null`, y `items`.
- Cada ítem contiene `id` string, `varianteId` string o `null`, `sku`, `nombre`,
  `cantidad`, `precioUnitario` y `subtotal`. Los importes son números.
- Un usuario existente sin pedidos recibe `200` con `[]`; id inválido responde
  `400` y usuario inexistente `404`. Esta ruta es de solo lectura.

## 14. Favoritos de usuarios

- `GET /usuarios/:usuarioId/favoritos` devuelve un array de productos
  favoritos: `id` string, `nombre`, `descripcion`, `marca`, `categoriaId`
  string o `null`, `fotoPortadaUrl` y `esDestacado`. Si aún no hay lista,
  devuelve `[]`.
- `POST /usuarios/:usuarioId/favoritos` recibe `{ "productoId": "<id>" }`,
  crea la lista si hace falta y responde `201` con `{ "productoId": "<id>" }`.
  Agregar dos veces el mismo producto responde `409`.
- `DELETE /usuarios/:usuarioId/favoritos/:productoId` quita solo ese favorito
  del usuario y responde `204` sin cuerpo. Si el usuario o producto no existe,
  responde `404`; un favorito que no pertenece a la lista responde `404`.
- Los ids inválidos o un body incorrecto responden `400`.

## 15. Smoke

- `scripts/smoke.js` debe cubrir cada endpoint nuevo: status,
  `Content-Type`, forma del body y al menos un caso de error.
- `npm run smoke` tiene que quedar verde antes de cerrar una tarea.
- El smoke se ejecuta en un puerto efímero y no necesita un servidor levantado
  a mano.

## Checklist rápida

- [ ] La ruta es un sustantivo plural en `kebab-case` español.
- [ ] El método y el status siguen la tabla.
- [ ] El JSON usa `camelCase` español y fechas ISO.
- [ ] Los errores tienen la forma `{ "error": "..." }`.
- [ ] La lógica está en dominio/servicios, no en rutas/controladores.
- [ ] El acceso a datos está en un repositorio.
- [ ] `scripts/smoke.js` cubre el endpoint y `npm run smoke` está verde.
