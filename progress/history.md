# Historial de sesiones (resumido)

## 2026-10-22 — conversion-express — Plantilla convertida a Node.js + Express

- **Objetivo:** transformar el arnés React en una plantilla backend Node.js + Express por capas, sin app de ejemplo.
- **Tareas:** (ninguna; reset de `feature_list.json` a plantilla limpia).
- **Archivos clave:** package.json, scripts/smoke.js, src/{app,server}.js, src/{routes,controllers,services,repositories,domain,middlewares}/, docs/*, AGENTS.md, CHECKPOINTS.md, README.md, init.sh, .opencode/agents/*, .opencode/skills/nomenclatura-es/SKILL.md.
- **Acción:** se eliminó el código React/CSS/Vite; se creó el scaffold Express con `GET /salud`, 404 y manejo centralizado de errores; se reescribieron docs y agentes; `init.sh` ahora verifica lint + smoke.
- **Cierre:** `./init.sh` verde; `npm run smoke` OK.

## 2026-10-27 — catalogo-postgres — Catálogo de productos sobre PostgreSQL

- **Objetivo:** historia de admin: crear, editar, dar de baja productos con fotos, precio, variantes, estado y stock; luego conectarlo a PostgreSQL (DDL del humano) y postman.
- **Tareas:** `productos-flujo-base`, `productos-editar-baja`, `productos-variantes`, `bd-infraestructura`, `productos-esquema-ddl-usuario` (rebasó la primera pasada de `productos-persistencia-bd`), `bd-configuracion-credenciales` — todas `done`.
- **Archivos clave:** src/{app,server}.js, src/domain/producto.js, src/repositories/{productoRepository,pool}.js, src/services/productoService.js, src/controllers/productoController.js, src/routes/{productoRoutes,index}.js, src/middlewares/{noEncontrado,manejadorErrores}.js, db/schema.sql, scripts/{smoke,bdInit}.js, postman/justina-backend.postman_collection.json, .env/.env.example.
- **Acción:** endpoints catálogo (POST/GET/PATCH/DELETE /productos + variantes con sku 409, atributos y fotos por variante, precio derivado); esquema oficial = DDL del usuario (24 tablas, bd:init idempotente); pool portable por DATABASE_URL o DB_* separadas; repo SQL parametrizado con transacciones, solo repositories/: importa pg.
- **Cierre:** `./init.sh` verde (lint + smoke); todas las tareas revisadas por el reviewer.

## 2026-10-29 — catalogo-categorias-imagenes — Categorías, fotos y vínculo de productos

- **Objetivo:** implementar el CRUD de categorías, asociarlas a productos y permitir subir imágenes para las variantes.
- **Tareas:** `categorias-crud`, `productos-categoria-id`, `imagenes-multipart`, `variantes-atributos-nombre` — todas `done`.
- **Archivos clave:** `src/{domain,repositories,services,controllers,routes}/categoria*`, `src/{domain,repositories,services,controllers,routes}/imagen*`, `src/repositories/productoRepository.js`, `db/schema.sql`, `scripts/smoke.js`.
- **Acción:** agregado `categoriaId` nullable, CRUD de categorías con FK `ON DELETE SET NULL`, carga multipart local bajo `/uploads` con límite de 10 MB y persistencia de nombres de atributos en `valor_variante.nombre`.
- **Cierre:** `npm run bd:init` repetido dos veces y `./init.sh` verde (lint + smoke).

## 2026-10-30 — fotos-drive — Resolver fotos de variantes desde Google Drive

- **Objetivo:** aceptar referencias de archivos de Drive al crear variantes y ofrecer URLs de imagen accesibles al frontend.
- **Tareas:** `fotos-variantes-google-drive` — `done`.
- **Archivos clave:** repositorio Google Drive, servicio/controlador de imágenes, dominio de productos, `docs/http.md`, `.env.example`, `scripts/smoke.js`.
- **Acción:** añadida búsqueda en carpeta configurada, resolución inequívoca por ID, respuestas 404/409 y proxy autenticado con alcance Drive de solo lectura.
- **Cierre:** `./init.sh` verde (lint + smoke); las llamadas reales a Drive quedan pendientes de validar con credenciales y carpeta configuradas.

## 2026-10-30 — fotos-locales — Resolver fotos de variantes desde almacenamiento local

- **Objetivo:** reemplazar Drive por archivos locales identificados por su nombre original.
- **Tareas:** `fotos-variantes-almacenamiento-local` — `done`.
- **Archivos clave:** `src/domain/imagen.js`, `src/repositories/imagenRepository.js`, servicios/controlador/rutas de imágenes, `src/services/productoService.js`, `docs/http.md`, `scripts/smoke.js`.
- **Acción:** cargas locales conservan nombre seguro, no sobrescriben duplicados y las variantes buscan ese nombre en `uploads/`; retirada la integración/dependencia Drive.
- **Cierre:** `./init.sh` verde (lint + smoke).

## 2026-10-30 — bajas-panel — Bajas desde el panel de productos

- **Objetivo:** quitar variantes, dar de baja productos y proteger categorías asociadas.
- **Tareas:** `bajas-panel-productos` — `done`.
- **Archivos clave:** rutas/controladores/servicios/repositorios de productos y categorías, `scripts/smoke.js`, `docs/http.md`.
- **Acción:** agregado DELETE de variante acotado a su producto; producto mantiene baja lógica; categoría responde 409 si tiene productos y solo se elimina al quedar libre.
- **Cierre:** `./init.sh` verde; smoke cubre 204, 404, 409 y pertenencia de variante.

## 2026-10-30 — fotos-variantes-multipart — Subir fotos de variantes

- **Objetivo:** recibir fotos multipart al crear y actualizar variantes.
- **Tareas:** `fotos-variantes-multipart` — `done`.
- **Archivos clave:** `src/middlewares/recibirFotosVariante.js`, `src/domain/imagen.js`, repositorios y servicios de imágenes/productos, `scripts/smoke.js`, `docs/http.md`.
- **Acción:** carga múltiple validada, nombres UUID en `uploads/productos/`, persistencia de URLs, y PATCH que conserva o reemplaza fotos según los archivos recibidos.
- **Cierre:** `./init.sh` verde; smoke verifica imágenes servibles, atributos JSON, conservación, reemplazo y errores 400/413.

## 2026-10-30 — urls-imagenes-seed — Verificar URLs de imágenes de ejemplo

- **Objetivo:** confirmar persistencia de fotos y corregir URLs inválidas de variantes en datos de ejemplo.
- **Tareas:** `persistir-url-imagenes-seed` — `done`.
- **Archivos clave:** `db/inserts.sql`, `scripts/smoke.js`.
- **Acción:** se usa `/uploads/remera.jpg` para la variante de remera negra y se quitan las referencias seed `/images/...` no servidas; smoke compara URL y `es_principal` de la respuesta con la fila PostgreSQL.
- **Cierre:** `./init.sh` verde contra una base temporal aislada; base temporal eliminada al terminar.

## 2026-11-03 — foto-portada-producto — Exponer foto de portada de producto

- **Objetivo:** permitir una portada de producto seleccionable entre las fotos de sus variantes.
- **Tareas:** `producto-foto-portada` — `done`.
- **Archivos clave:** `db/schema.sql`, dominio/repositorio/servicio de productos, `scripts/smoke.js`, `docs/http.md`.
- **Acción:** persistencia y respuesta de `fotoPortadaUrl`, validación de pertenencia, `null` automático y limpieza transaccional al reemplazar fotos o quitar variantes.
- **Cierre:** `./init.sh` verde; frontend postergado según pedido.

## 2026-11-06 — galeria-fotos-patch — Galería final de fotos en PATCH de variante

- **Objetivo:** que `PATCH /productos/:productoId/variantes/:varianteId` reciba la galería final con fotos existentes y archivos nuevos.
- **Tareas:** `variantes-galeria-fotos-patch` — `done`.
- **Archivos clave:** `src/domain/producto.js`, `src/services/productoService.js`, `src/repositories/productoRepository.js`, `docs/http.md`, `scripts/smoke.js`.
- **Acción:** `fotos` acepta `{url}` de la variante y `{archivo: índice base 0}` de la request; valida pertenencia/índices/única principal, persiste el orden exacto, borra omitidas, descarta archivos huérfanos y limpia `fotoPortadaUrl`.
- **Cierre:** reviewer `APPROVED`; `./init.sh` verde.

## 2026-11-12 — postman-coleccion — Actualizar colección Postman

- **Objetivo:** reflejar en Postman todos los endpoints vigentes de la API.
- **Tareas:** `postman-coleccion-completa` — `done`.
- **Archivos clave:** `postman/justina-backend.postman_collection.json`.
- **Acción:** reescritura con 4 carpetas (Productos, Variantes, Categorías, Imágenes), 13 requests, variables `baseUrl`/`idProducto`/`idVariante`/`idCategoria`, scripts que guardan IDs y multipart para variantes e imágenes.
- **Cierre:** reviewer `APPROVED`; `./init.sh` verde sin cambios en `src/`.

## 2026-11-13 — inserts-ropa-imagenes-locales — Inserts con imágenes locales

- **Objetivo:** que los datos de prueba de ropa usen fotos propias en `uploads/productos` en vez de URLs externas.
- **Tareas:** `inserts-ropa-imagenes-locales` — `done`.
- **Archivos clave:** `db/inserts-ropa-prueba.sql`.
- **Acción:** se creó el catálogo idempotente de ropa (14 productos, 48 variantes, 96 imágenes, 42 especificaciones) y se reemplazaron las 96 URLs de picsum por `/uploads/productos/<seed>.jpg`; las 14 portadas apuntan a la primera foto principal de una variante del mismo producto.
- **Cierre:** reviewer `APPROVED`; doble ejecución sobre `db/schema.sql` sin duplicados; `./init.sh` verde.

## 2026-11-13 — variantes-huerfanas — Reparar vínculo de variantes

- **Objetivo:** identificar por qué la API no devolvía las variantes insertadas y corregir la integridad de las relaciones.
- **Tareas:** `reparar-relacion-variantes-producto` — `done`.
- **Archivos clave:** `db/schema.sql`, `db/inserts-ropa-prueba.sql`, `scripts/smoke.js`, `docs/verificacion.md`.
- **Acción:** se detectó que `variante` no tenía FK y que el smoke borraba productos globalmente; se agregaron migraciones condicionales, el smoke ahora aísla/limpia solo sus filas y el seed re-enlaza variantes de muestra huérfanas.
- **Datos:** restaurados 14 productos de muestra y enlazadas 48 variantes; quedan 2 variantes `MATE-IMP-*` sin producto, preservadas. Los productos originales borrados por el smoke requieren respaldo para recuperarse.
- **Cierre:** el repositorio expone 48 variantes de ropa; `./init.sh`, lint, smoke y reejecución del seed pasan.

## 2026-11-13 — configuracion-banners — Endpoints para el frontend

- **Objetivo:** implementar configuración de tienda y gestión de banners, y verificar la subida de imágenes.
- **Tareas:** `configuracion-banners` — `done`.
- **Archivos clave:** `src/{domain,repositories,services,controllers,routes}/{configuracion,banner}*`, `scripts/smoke.js`, `docs/http.md`.
- **Acción:** agregados GET/PUT `/configuracion`, CRUD `/banners`, validación de IDs y PATCH parcial seguro ante actualizaciones concurrentes; el smoke verifica la URL de imagen y restaura datos.
- **Cierre:** `./init.sh` verde (lint + smoke); revisión cerrada con fixes para rango int4 y limpieza ante fallas.

## 2026-11-18 — productos-es-destacado — Flag de destacado en productos

- **Objetivo:** desbloquear el frontend de productos destacados exponiendo el flag en la API.
- **Tareas:** `productos-es-destacado` — `done` (reviewer `APPROVED`).
- **Archivos clave:** `src/domain/producto.js`, `src/repositories/productoRepository.js`, `db/schema.sql`, `scripts/smoke.js`, `docs/http.md`.
- **Acción:** default `false` y validación booleana, mapeo y persistencia en BD, `ALTER TABLE ... IF NOT EXISTS` idempotente y smoke extendido con relectura y caso 400.
- **Cierre:** `./init.sh` verde (lint + smoke); sin cambios en servicios, controladores, rutas ni frontend.

## 2026-11-23 — configuracion-url-logo — Logo editable en la configuración

- **Objetivo:** permitir guardar y leer `urlLogo` (string | null) en GET/PUT `/configuracion` sin error de whitelist.
- **Tareas:** `configuracion-url-logo` — `done` (reviewer `APPROVED`).
- **Archivos clave:** `src/domain/configuracion.js`, `src/repositories/configuracionRepository.js`, `scripts/smoke.js`, `docs/http.md`.
- **Acción:** `urlLogo` pasó a ser campo obligatorio `string | null`, persistido como `url_logo` en `configuracion_web` y devuelto tal cual; `null` quita el logo sin error.
- **Verificación:** smoke con URL, null y 400 por tipo inválido, con restauración del valor previo; smoke manual con curl; servicios, controladores, rutas y POST /imagenes intactos.
- **Cierre:** `./init.sh` verde (23 tareas, lint + smoke).

## 2026-11-24 — configuracion-beneficios — Beneficios en la configuración de la tienda

- **Objetivo:** agregar `beneficios` a GET/PUT `/configuracion` y persistirlos con la configuración, eliminando el 400 de la whitelist.
- **Tareas:** `configuracion-beneficios` — `done` (implementer `done`, reviewer `APPROVED`).
- **Archivos clave:** `src/domain/configuracion.js`, `src/repositories/configuracionRepository.js`, `scripts/smoke.js`, `docs/http.md`.
- **Acción:** campo obligatorio con 4 objetos `{ id, titulo, texto }` (ids `envio`, `cambios`, `atencion`, `pago`), orden respetado, validación backend de textos no vacíos; JSON en `configuracion_web` con clave `beneficios` y `[]` cuando no hay valor guardado.
- **Verificación:** smoke con PUT/GET, persistencia SQL, orden, `[]` inicial y casos 400, restaurando el valor previo; servicios, controladores, rutas, DDL y frontend intactos.
- **Cierre:** `./init.sh` verde (24 tareas, lint + smoke).

## 2026-11-26 — beneficios-dinamicos — Validación dinámica de beneficios

- **Objetivo:** aceptar de 0 a 8 beneficios con ids arbitrarios e icono desde el catálogo.
- **Tareas:** `configuracion-beneficios` — `done`.
- **Archivos clave:** `src/domain/configuracion.js`, `scripts/smoke.js`, `docs/http.md`.
- **Acción:** reemplazada la validación fija de cuatro ids por longitud máxima 8, ids únicos y no vacíos, claves exactas e iconos válidos.
- **Verificación:** smoke backend con 0 y 1 beneficio, persistencia e invalidaciones; datos restaurados y `./init.sh` verde.
