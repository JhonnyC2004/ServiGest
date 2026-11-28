# Backlog, equipo y plan

## Reparto

Cada integrante es dueño de un módulo completo (base de datos, API, pantallas y pruebas), para que todos puedan defender frontend y backend.

| Integrante | Módulo | Backend | Frontend |
|---|---|---|---|
| **A** — _nombre_ | Seguridad y usuarios | auth, JWT, roles, restablecimiento, CRUD usuarios, `errorHandler`, `validate` | Login, recuperar, perfil, `ProtectedRoute`, `AppShell`, `useAuth` |
| **B** — _nombre_ | Clientes, técnicos y catálogos | CRUD clientes, sedes, técnicos, especialidades, categorías, prioridades; borrado restringido | Plantilla admin, `DataTable`, `FilterBar`, `Pagination`, `ConfirmDialog` |
| **C** — _nombre_ | Solicitudes | Registro, lista con filtros, detalle, máquina de estados, historial, adjuntos | Lista, nueva solicitud, detalle, `StatusBadge`, `HistoryTimeline`, `StateActionButtons` |
| **D** — _nombre_ | Asignación, seguimiento, avisos y dashboard | Asignación, SLA, notificaciones SSE, indicadores | Modal asignar, tablero de carga, campana, dashboard, `SlaIndicator` |

Compartido: modelo de datos y datos semilla (todos, semana 1), OpenAPI (cada uno documenta sus endpoints), pruebas E2E (C y D), despliegue (A y B), manuales y video (todos).

## Plan de cinco semanas

| Semana | Hito | A | B | C | D |
|---|---|---|---|---|---|
| 1 | Diseño y backlog aprobados | Arquitectura, seguridad | Modelo de datos | Estados y reglas, flujos | API, wireframes |
| 2 | Backend, autenticación y API | Auth + usuarios | CRUD catálogos | Solicitudes + estados | Asignación + SLA |
| 3 | Frontend integrado | Login, layout, rutas | Pantallas admin | Lista, formulario, detalle | Modal asignar, carga |
| 4 | Reglas avanzadas, avisos, dashboard | Restablecimiento, perfil | Vigencias y restricciones | Adjuntos, reapertura | SSE, dashboard |
| 5 | Pruebas, despliegue, documentación | Despliegue | Manual técnico | E2E, informe de pruebas | Manual de usuario, video |

Revisiones formativas: fin de semana 2 (arquitectura y API) y fin de semana 4 (integración y reglas).

## Avance (27/11/2026)

| Tarea | Estado | Notas |
|---|---|---|
| T-01 Esquema, migración y trigger de historial | Hecho | Las 16 tablas del modelo, el trigger que vuelve inalterable el historial, el índice de asignación activa y los CHECK |
| T-02 Datos semilla | Hecho | `npm run seed` (catálogos base) y `npm run seed:demo` (40 solicitudes de ejemplo) |
| T-03 a T-07, T-13, T-14 y T-17 Seguridad, usuarios y administración | Hecho | Backend y pantallas: login, primer acceso, perfil, restablecimiento, usuarios y catálogos |
| T-08 Registrar y listar solicitudes | Hecho | Filtro `plazo` validado con los cinco estados SLA permitidos y documentado; `cancelada` produce `422 VALIDACION` |
| T-09 Cambio de estado con historial | Hecho | |
| T-10 Asignación y reasignación | Hecho | La carga se consulta mediante `GET /tecnicos/carga`; no se requiere `GET /solicitudes/:id/tecnicos-sugeridos` |
| T-11 Cálculo de plazos | Hecho | `services/sla.js` |
| T-12 OpenAPI y Swagger UI | Hecho | `/api/openapi.yaml` y `/api/docs` operativos; contrato y `04-api.md` sincronizados, con pruebas |
| T-21 Pruebas unitarias de reglas | Hecho | Reglas 1 a 6 y 8 |
| T-22 Pruebas de integración y autorización por rol | Hecho | Suite completa verificada: 29 pruebas de integración pasaron contra `db_test` en `localhost:5433`, incluidas comprobaciones de autorización por rol |
| T-19 Notificaciones | Hecho | API, flujo SSE en vivo, campana con contador y recarga del detalle sin refrescar (requisito 5.5) |
| T-15 Lista, nueva solicitud y detalle | Hecho | Pantallas de los cuatro roles según el diseño del prototipo: filtros, paginación, acciones por estado y rol, modales con comentario o resolución, historial y estados de carga, vacío y error |
| T-16 Modal asignar y tablero de carga | Hecho | `GET /tecnicos/carga`, tablero "Carga de técnicos" y carga actual en el modal de asignar |
| T-18 Adjuntos | Hecho | Subida al registrar y desde el detalle, lista y descarga, con validación de tipo, tamaño y cantidad |
| T-23 E2E | Hecho | `frontend/e2e/app.spec.ts`: "registro → asignación → atención" y "consulta → seguimiento → cierre" |
| Inicio por rol y notificaciones | Hecho | Resumen y "Primeros pasos" por rol (07-onboarding.md) y página completa de notificaciones |
| T-20 Dashboard | Hecho | Indicadores del 5.6 con filtros por periodo, categoría, técnico y cliente; gráfico de evolución con tabla accesible |
| Diseño responsivo | Hecho | Revisadas a 375 px todas las pantallas, sin desborde horizontal: menú en una fila deslizable, solicitudes como tarjetas y panel de notificaciones a lo ancho |
| Sesión vencida | Hecho | Un 401 cierra la sesión y lleva al login con aviso (pantallas E08 y E11 del diseño) |
| T-24 Despliegue | Hecho | Frontend en Cloudflare Pages, API en Railway y PostgreSQL en Neon; aplicación y health check de la API verificados con respuesta 200 |
| T-25 Manuales, informe de pruebas y video | Hecho | [Manual de usuario](../manuales/manual-usuario.md) y [PDF](../manuales/Manual_Usuario_ServiGest.pdf), [manual técnico](../manuales/manual-tecnico.md) y [PDF](../manuales/Manual_Tecnico_ServiGest.pdf), [informe final de pruebas](../informe-pruebas.md) y [PDF](../Informe_Final_Pruebas_ServiGest_T25.pdf); video de demostración terminado |

## Backlog inicial

| ID | Tarea | Historias | Dueño | Semana |
|---|---|---|---|---|
| T-01 | Esquema Prisma, migración inicial y trigger de historial | – | Todos | 1–2 |
| T-02 | Datos semilla | – | B | 2 |
| T-03 | Login, `auth`, `requireRole`, `errorHandler` | HU-01, 02 | A | 2 |
| T-04 | CRUD usuarios | HU-40 | A | 2 |
| T-05 | CRUD clientes y sedes | HU-41 | B | 2 |
| T-06 | CRUD técnicos y especialidades | HU-42 | B | 2 |
| T-07 | CRUD categorías y prioridades | HU-43 | B | 2 |
| T-08 | Registrar y listar solicitudes con filtros y paginación | HU-10, 11, 20, 30 | C | 2 |
| T-09 | Cambio de estado con tabla de transiciones e historial | HU-13, 15, 21, 25, 26, 31–34 | C | 2 |
| T-10 | Asignación y reasignación con validaciones | HU-22, 23 | D | 2 |
| T-11 | Cálculo de plazos y estado del plazo | HU-24 | D | 2 |
| T-12 | OpenAPI y Swagger UI | – | Todos | 2 |
| T-13 | Layout, rutas protegidas, login | HU-01, 02 | A | 3 |
| T-14 | Pantallas de administración | HU-40–43 | B | 3 |
| T-15 | Lista, nueva solicitud y detalle | HU-10–13 | C | 3 |
| T-16 | Modal asignar y tablero de carga | HU-22, 23, 27 | D | 3 |
| T-17 | Restablecimiento de contraseña y perfil | HU-03, 04 | A | 4 |
| T-18 | Adjuntos | HU-10 | C | 4 |
| T-19 | Notificaciones y SSE | HU-14 | D | 4 |
| T-20 | Dashboard | HU-28, 44 | D | 4 |
| T-21 | Pruebas unitarias de reglas 1, 2, 4, 5, 6 | – | C, D | 2–4 |
| T-22 | Pruebas de integración y de autorización por rol | – | Cada dueño | 2–4 |
| T-23 | E2E: registro–asignación–atención y consulta–seguimiento–cierre | – | C, D | 5 |
| T-24 | Despliegue | – | A, B | 5 |
| T-25 | Manuales, informe de pruebas, video | – | Todos | 5 |

## Checklist del enunciado

| Sección | Requisito | Dónde queda cubierto |
|---|---|---|
| 4 | Arquitectura en capas; el frontend no toca la BD | `01-arquitectura.md` |
| 4 | React funcional, Hooks, rutas protegidas, formularios validados, responsivo | `ux/04`, `ux/05` |
| 4 | Express; lógica crítica en servidor | `01-arquitectura.md`, `03-estados-y-reglas.md` |
| 4 | REST, JSON, códigos HTTP, errores centralizados, paginación, filtros | `04-api.md` |
| 4 | PostgreSQL con claves, restricciones, índices, migraciones | `02-modelo-datos.md` |
| 4 | Hash, autenticación, roles, secretos | `05-seguridad.md` |
| 4 | Git con aportes verificables; configuración por ambiente | `01-arquitectura.md` |
| 4 | OpenAPI y guía de ejecución | T-12, `README.md` |
| 5.1 | Autenticación, cierre de sesión, restablecimiento, perfiles, 4 roles | HU-01–04, `05-seguridad.md` |
| 5.2 | CRUD con duplicidad, integridad, vigencia, restricción al eliminar | HU-40–43, `02-modelo-datos.md` |
| 5.3 | Solicitud con código, categoría, prioridad, descripción, sede, equipo, adjuntos; 8 estados; historial inalterable | `02-modelo-datos.md`, `03-estados-y-reglas.md` |
| 5.4 | Asignación y reasignación justificada; plazos; por vencer; registro de transiciones | `03-estados-y-reglas.md` |
| 5.5 | Notificaciones y actualización sin recarga | SSE, `04-api.md` |
| 5.6 | Dashboard con datos reales y filtros por rol | `04-api.md`, `ux/04` |
| 6 | Ocho reglas de negocio | Tabla en `03-estados-y-reglas.md` |
| 7 | Ocho endpoints mínimos | `04-api.md` |
| 8 | Entidades mínimas, diagramas lógico y físico, datos de prueba | `02-modelo-datos.md` |
| 8 | Unitarias (≥5 reglas), integración, 2 E2E, autorización, entradas inválidas | T-21, T-22, T-23 |
| 8 | Estados de carga, error y vacío; responsivo | `ux/04`, `ux/05` |
| 9 | Manuales, informe de pruebas, despliegue, video | Semana 5 |
