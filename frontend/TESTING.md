# Pruebas de Sonido Vivo

## Demostración de 18 casos

Desde `frontend/`, ejecuta `npm test`. La selección de `vitest.config.ts` reúne **18 casos en 15 archivos**. Se esperan 15 aprobados y 3 fallidos. Vitest devuelve el código 1 porque las tres comprobaciones de demostración usan expectativas incorrectas a propósito.

| Archivo en `src/Tests/demostracion/` | Expectativa intencionalmente incorrecta | Comportamiento correcto |
| --- | --- | --- |
| Boton.test.tsx | Un clic genera dos eventos | Un clic genera un evento |
| Inventario.test.tsx | El listado tiene un producto adicional | El listado contiene los productos iniciales |
| ProductoAgotado.test.tsx | Se puede agregar un producto agotado | El botón está deshabilitado |

Cada uno lleva la marca `[Fallo intencional]`. Si falla cualquier otro caso, revisa el resultado aunque el total de fallos sea tres. Para guardar el detalle ejecuta `npm test -- --reporter=json --outputFile=resultado-demostracion.json`.

## Verificación completa y cobertura

La verificación independiente conserva los **28 archivos y 44 casos originales**. Excluye las tres demostraciones. La cobertura de esta tabla corresponde a los 44 casos.

**Resultado de la suite completa** · 44 casos aprobados y 0 fallidos.

| Métrica de la interfaz web | Cubierto / total | Cobertura |
| --- | ---: | ---: |
| Líneas | 477 / 720 | 66,25 % |
| Sentencias | 524 / 816 | 64,21 % |
| Funciones | 165 / 254 | 64,96 % |
| Ramas | 417 / 604 | 69,03 % |

## Ejecución

Desde `frontend/`, instala las dependencias con `npm ci` si es necesario. Ejecuta cada comando por separado.

```sh
npm run test:completa
npm run test:coverage -- --coverage.reportOnFailure
npm run build
```

Para reproducir la medición anterior y guardar los resultados por caso, ejecuta

```sh
npm run test:coverage -- --coverage.reportOnFailure --reporter=json --outputFile=testing-results.json
```

## Archivos de la verificación completa

| Archivo | Comportamiento verificado |
| --- | --- |
| LoginVacio.test.tsx | campos obligatorios vacíos |
| LoginCorreoInvalido.test.tsx | formato de correo inválido |
| LoginPasswordCorta.test.tsx | longitud mínima de contraseña |
| LoginValido.test.tsx | envío de credenciales válidas |
| LoginCredencialesIncorrectas.test.tsx | mensaje de autenticación incorrecta |
| ButtonPropsEvento.test.tsx | propiedades y evento del átomo Botón |
| ProductCardDatosEvento.test.tsx | renderizado por propiedades y evento agregar |
| ProductCardAgotado.test.tsx | comportamiento condicional sin existencias |
| CatalogListaCompleta.test.tsx | listado completo de productos |
| CatalogFiltrosCombinados.test.tsx | filtro combinado texto/categoría |
| CatalogSinResultados.test.tsx | estado sin resultados |
| StockReabastecer.test.tsx | lectura de inventario y actualización de existencias |
| UsuariosFormulario.test.tsx | creación, edición con y sin cambio de contraseña, correo duplicado y cancelación |
| UsuariosCambiarEstado.test.tsx | listado y cambio de estado de usuario |
| CarritoAgregarQuitar.test.tsx | eventos y cambio de estado del carrito |
| PedidosConsultaCondicional.test.tsx | resultado condicional de seguimiento |
| CRUDCrearProducto.test.tsx | creación de un producto |
| CRUDLeerProductos.test.tsx | lectura de todos los productos |
| CRUDActualizarProducto.test.tsx | modificación de un producto |
| CRUDEliminarProducto.test.tsx | eliminación de un producto |
| ProductoDetalleRuta.test.tsx | ruta parametrizada y detalle correcto |
| BootstrapResponsivo.test.tsx | clases Bootstrap responsivas del catálogo |
| AyudaContacto.test.tsx | solicitudes de soporte y permisos por rol |
| CarritoPersistencia.test.tsx | recarga, aislamiento por cuenta, existencias y datos dañados |
| Checkout.test.tsx | despacho, pago simulado y comprobante |
| InventarioPermisos.test.tsx | lectura para vendedor y acciones para administrador |
| PedidosHistorial.test.tsx | detalles y permisos sobre los pedidos |
| ProductImage.test.tsx | recuperación de imágenes y aviso de error |

## Servicios y alcance de las pruebas

La aplicación usa `src/services/api.ts` para acceder a la puerta de enlace de la API mediante `VITE_API_URL` (por defecto `http://localhost:8080`). Los [microservicios](../backend/ARQUITECTURA.md) de usuarios, productos, pedidos y notificaciones tienen bases de datos independientes. El carrito se guarda en `localStorage` y la sesión en `sessionStorage`. El pago es simulado.

Vitest usa React Testing Library y jsdom. Algunas pruebas simulan respuestas de la API. Las cuatro pruebas CRUD ejercitan el repositorio en memoria de `src/data/productRepository.ts`, que `src/Tests/setup.ts` restablece después de cada caso. La cobertura mide la interfaz web y no verifica la persistencia en las bases de datos ni la integración completa con la puerta de enlace.

## Cobertura

Al finalizar correctamente, el comando de cobertura traduce los informes HTML al español mediante `scripts/traducir-cobertura.mjs`. El proveedor V8 muestra el resumen en consola. Abre `coverage/index.html` para consultar las líneas por archivo. Los datos también están en `coverage/coverage-summary.json` y `coverage/lcov.info`. El archivo `testing-results.json` contiene los resultados por caso. La carpeta `coverage/` está excluida de Git y se regenera localmente.

## Archivos incluidos/excluidos

La cobertura incluye `src/**/*.{ts,tsx}` y excluye:

- `src/Tests/**` (código de pruebas),
- `src/main.tsx` (punto de arranque),
- declaraciones `.d.ts`,
- `src/types.ts` (tipos sin lógica ejecutable).

