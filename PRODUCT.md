# Product

## Platform

web

## Users

- **Coordinador** (usuario principal del rediseño): personal de ServiGest que trabaja en escritorio y revisa muchas solicitudes seguidas para aprobarlas, asignarlas y reasignarlas, vigilar plazos y cerrarlas.
- **Técnico**: atiende sus solicitudes asignadas, pide información al cliente y documenta la resolución.
- **Cliente**: persona de contacto de una organización con contrato. Registra solicitudes, consulta su estado y responde cuando le piden información.
- **Administrador**: gestiona usuarios, clientes y sedes, técnicos, catálogos y parámetros, y consulta los indicadores globales.

Todos usan una sola aplicación cuyo menú cambia según el rol. Escritorio primero, adaptable a móvil.

## Product Purpose

ServiGest gestiona solicitudes de servicio técnico de principio a fin: registro, aprobación, asignación de un técnico adecuado, atención, resolución y cierre, con el plazo (SLA) calculado y visible en todo momento. Reemplaza las solicitudes que hoy llegan por llamada y por correo con un solo registro auditado. Éxito: ninguna solicitud se pierde, el coordinador sabe en segundos qué espera una decisión suya y qué va a vencer, y cada cambio queda en el historial.

## Positioning

La asignación no se hace a mano alzada: el sistema solo deja asignar un técnico con la especialidad de la categoría, disponible y por debajo de su carga máxima, y toda transición sigue una máquina de estados explícita con auditoría. El plazo es una regla del backend (horas según prioridad), no una estimación.

## Operating Context

- Proyecto integrador de Desarrollo de Aplicaciones Web Avanzado, Universidad de Guayaquil, 2026 C2. Se presenta y defiende en clase ante el docente.
- ServiGest es una empresa **ficticia**: no hay marca, logo ni colores heredados que respetar.
- Estados de una solicitud: registrada → aprobada → asignada → en proceso ⇄ pendiente de información → resuelta → cerrada; cancelada desde registrada o aprobada; reapertura auditada de cerrada a en proceso. Fuente: [docs/tecnico/03-estados-y-reglas.md](docs/tecnico/03-estados-y-reglas.md).
- Plazo: crítica 4 h, alta 8 h, media 24 h, baja 72 h (editables). Estado del plazo: a tiempo, por vencer (menos del 20 % restante), vencida; al resolverse, cumplida o incumplida.
- Notificaciones dentro de la aplicación, en vivo por SSE.
- Idioma: español. Códigos de solicitud con el formato `SOL-2026-000126`.

## Capabilities and Constraints

- Stack existente: React + TypeScript + Vite, Tailwind CSS, shadcn/ui (frontend); Node.js + Express, PostgreSQL + Prisma (backend).
- Roles y permisos por ruta en [docs/ux/02-sitemap.md](docs/ux/02-sitemap.md); historias de usuario en [docs/ux/01-roles-e-historias.md](docs/ux/01-roles-e-historias.md).
- Cancelar, pedir información, reasignar, devolver una resuelta y reabrir exigen un comentario o una justificación. Cerrar exige resolución documentada.
- Sin registro público: las cuentas de cliente las crea el administrador.

## Brand Commitments

- El nombre es ServiGest. No hay logo ni identidad visual heredada: el rediseño define una nueva.
- El rediseño (2026-11-28) cuida la estructura, la densidad, la tipografía y la interacción, con nombre, textos y datos propios de ServiGest.
- No debe parecer de juguete: es una herramienta de trabajo diario.
- Tiene que verse seria y defendible al presentarla en clase.

## Evidence on Hand

- Documentación UX y técnica en `docs/ux/` y `docs/tecnico/`, prototipo navegable en `docs/ux/prototipo.html`.
- No hay clientes, técnicos ni solicitudes reales: todo dato de pantalla es de demostración y se marca como tal. No se inventan métricas de uso ni testimonios.

## Product Principles

1. Lo primero que se lee de una solicitud es su estado y si va a tiempo.
2. La acción que toca ahora es una sola y está a mano; las demás no compiten con ella.
3. Toda decisión deja rastro: quién, cuándo y por qué.
4. El sistema impide lo inválido (técnico sin especialidad, cierre sin resolución) en vez de explicarlo después.
5. La densidad se gana: el coordinador ve mucho de una vez sin perder legibilidad.

## Accessibility & Inclusion

Contraste de texto ≥ 4,5:1, foco visible, objetivo táctil ≥ 24 px en escritorio y ≥ 36 px en móvil, estados y errores con texto (nunca solo color), uso completo con teclado y a 200 % de zoom.
