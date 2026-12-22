# Nutriline Client

Frontend con React + TypeScript + Vite. Incluye autenticación, lectura clínica y
alta/edición de pacientes y guardado de consultas con evaluación completa conectados a la API.
No se usa Next.js ni Firebase.

## Soporte y administración

- `/dashboard/soporte`, accesible en el menú de la cuenta: tickets de errores,
  dudas y pagos. Máximo 3 activos por nutriólogo, comprobado por el backend.
  Puede seguir respondiendo o cerrar uno para liberar espacio.
- `/admin`, solo para ADMIN: resumen de usuarios y tickets, sin pagos ni
  suscripciones. React Router DOM separa `/admin/usuarios`,
  `/admin/usuarios/:id`, `/admin/soporte` y `/admin/bitacora`.
- Desde el detalle de usuario se puede bloquear/desbloquear con motivo y
  confirmación. Bloquear revoca sesiones y enlaces de recuperación pendientes;
  desbloquear exige iniciar sesión de nuevo. No se borran datos y las cuentas
  administradoras están protegidas contra bloqueo.
- La bitácora permite filtrar por usuario afectado, acción y fechas UTC. Incluye
  bloqueos/desbloqueos e historial de soporte con enlaces a los tickets.
- Adyen/Mercado Pago **todavía no están integrados**. No hay cobros simulados,
  escritura manual de pagos ni cambios de acceso por suscripción.
- Requiere desplegar el backend y aplicar la migración aditiva
  `20261125090000_support_and_billing` y
  `20261125100000_admin_account_events`; consultar `nutriline-server/SUPPORT.md`.
  No se aplican migraciones automáticamente desde el cliente.

## Conexión a la API

El modo predeterminado es **API**, incluso sin `.env.local`. Copiar `.env.example`
a `.env.local` si se necesitan ajustes y reiniciar Vite:

```dotenv
VITE_DATA_SOURCE=api
VITE_API_URL=http://localhost:3001/api/v1
```

- El backend debe incluir `http://localhost:5173` en `CORS_ORIGINS` y reiniciarse
  tras cambiar su `.env`. El guard de autenticación también comprueba `Origin`.
- Usar únicamente las cuentas ficticias del backend y su contraseña de desarrollo
  ya configurada. No añadir contraseñas, tokens ni secretos a variables `VITE_*`.
- TanStack Query gestiona lecturas, cancelación, caché por cuenta y paginación.
  Zustand mantiene la sesión en memoria; Informed gestiona los formularios.
- Login, logout y restauración usan cookie HttpOnly; el access token no se persiste.
  Las renovaciones concurrentes comparten promesa y usan Web Locks entre pestañas.
  BroadcastChannel comunica salida/cambio de cuenta, nunca tokens.
- Sin Web Locks, la restauración exige iniciar sesión de nuevo. Una respuesta
  incierta al renovar **no se reintenta**; requiere un nuevo login. Logout fallido
  limpia el cliente y abre el login, indicando que el servidor aún no confirmó el cierre.
- Sesión con vencimiento absoluto de **24 horas desde el login**, sin extenderlo
  al renovar el token. La API devuelve `sessionExpiresAt`; el cliente lo conserva
  en memoria y programa la salida. Al vencer limpia sesión/caché y redirige a
  `/login`, también al volver a una pestaña suspendida. Comprueba el límite antes
  de cada petición para no enviar capturas vencidas. No hay reintentos de escritura.
- Sin sesión válida o si falla su restauración, se abre el login con el aviso,
  no una pantalla privada detenida. El backend comprueba también el límite en
  sesiones antiguas de siete días, desde el inicio original de su familia. No
  depende de la hora del navegador para autorizar peticiones. Reiniciar el backend
  tras actualizar; no requiere migración ni cambios en contraseñas.
- Directorio: búsqueda y paginación del servidor, activos/archivados y orden A–Z.
  La última consulta se etiqueta como no disponible, no como ausencia de consultas.
- Expediente e historial: solo lectura, con consultas individuales, medidas y
  resultados numéricos devueltos por el servidor; sin clasificación inventada.
- Desde el directorio se puede **Registrar paciente** y desde el expediente
  activo, **Editar paciente**. Informed valida antes de la revisión; la petición
  solo se envía al confirmar **Guardar paciente**, usando mutaciones TanStack Query.
- Alta/edición guardan nombre, nacimiento, contacto, ocupación, género opcional
  y nacionalidad del catálogo original. Solo nombre y nacimiento son obligatorios.
  Los vacíos opcionales se envían como `null`; PATCH envía únicamente cambios.
- La revisión y los errores conservan el formulario. La edición incluye la versión
  `expectedUpdatedAt`: un 409 no sobrescribe datos de otra pestaña. Los pacientes
  archivados no se editan. El éxito actualiza la caché por cuenta y el directorio,
  y abre el expediente con confirmación explícita del alcance guardado.
- No se reintentan escrituras automáticamente. Tras un 401 se intenta renovar la
  sesión y se pide confirmar de nuevo; una respuesta incierta bloquea reenvíos
  para no duplicar altas y permite comprobar el directorio en otra pestaña.
- La fotografía queda fuera de alcance por decisión del usuario, sin selección ni descarte silencioso.
  Motivo, síntomas y los demás módulos pertenecen a la evaluación clínica, que no
  se presenta como guardada al crear una ficha de paciente.
- El backend requiere aplicar `20261113080000_patient_identity` con
  `npm run db:migrate:deploy` y regenerar Prisma (`npm run db:generate`), utilizando
  su configuración local. La migración es aditiva y no modifica pacientes existentes.
- Inicio muestra un resumen propio conectado a `GET /dashboard` (ver abajo).
  El directorio global de consultas usa `GET /consultations`; el expediente permite archivar pacientes con confirmación explícita.
  Agenda y citas conectadas a API con comprobación de cruces en MySQL.
  Menús independientes disponibles en el expediente, con migración aplicada y
  persistencia MySQL verificada en este entorno (ver sección siguiente).
  No hay guardado parcial ni respaldo automático con fixtures ante errores.
- Desde el expediente activo, **Nueva consulta** permite registrar los seis pasos:
  contexto y síntomas, 39 medidas (38 originales y supraespinal), bioquímica,
  R24, hábitos/actividades y selección de fórmulas. La ficha de identidad permanece separada.
  También sirve para la primera evaluación, después de registrar al paciente.
- Solo **Guardar consulta**, tras revisar, envía la evaluación completa en una
  transacción. Conserva borradores excluidos sin usarlos en cálculos. Peso/talla y
  fecha de medición solo son obligatorios con medidas capturadas; ausencia no es cero.
- Una respuesta incierta bloquea cambios y permite repetir **el mismo envío**:
  `clientRequestId` y contenido idénticos devuelven la misma consulta. Nunca se
  reintenta automáticamente. La versión del paciente evita guardar sobre una ficha obsoleta.
- Las consultas nuevas calculan en servidor antropometría, fórmulas disponibles,
  nutrientes R24 y actividad: 47 estados, conservados bajo `serverCalculations`
  con versión, fecha, hash de entradas y catálogo. La instantánea del cliente
  permanece separada y no determina los resultados del servidor. **Calcular no
  equivale a validación clínica, diagnóstico ni prescripción.**
- El detalle usa los resultados persistidos del servidor, sin recalcularlos al
  abrir. Las consultas anteriores sin motor conservan su instantánea del cliente
  etiquetada como histórica; una versión desconocida no cae a cálculos locales.
  Los historiales omiten la captura pesada. No se reescriben consultas antiguas.
- El motor `nutriline-server-assessment-1` replica los métodos ya disponibles,
  incluidos sus límites de edad/sexo/población y dependencias. Métodos pendientes
  permanecen sin resultado. R24 sigue limitado a seis referencias históricas, no
  al catálogo completo; alimentos libres/referencias incoherentes no generan
  nutrientes. Subtotales conocidos nunca se convierten en consumo diario completo.
- Aplicar además `20261113090000_complete_assessment` y regenerar Prisma en el
  backend. Es aditiva: no reescribe consultas existentes. Límite técnico: 80 KB de
  evaluación y 95 KB del envío; nunca se truncan capturas para cumplirlo.
- Los archivos PDF no se almacenan: el backend conserva los datos y el frontend
  genera el documento con React PDF cuando se necesita visualizarlo o descargarlo.
  La fotografía queda fuera de alcance por ahora. Los PDF locales
  de captura son borradores, no comprobantes del guardado. Salir de la pantalla
  descarta el borrador en memoria; no existe recuperación tras recargar.
- `FullPageLoader` usa un Lottie local original de un plato saludable, cargado
  bajo demanda, con alternativa estática y respeto de movimiento reducido.
  Directorio, expediente e historial tienen shimmers; las recargas conservan
  contenido e indican actualización sin porcentajes ficticios.

Para explorar las funciones de demostración descritas en las secciones siguientes,
usar **`VITE_DATA_SOURCE=demo`** y reiniciar Vite. Este modo no autentica ni hace
peticiones a la API. Vitest configura demo explícitamente para las suites existentes;
las nuevas suites API activan ese modo y prueban el transporte con respuestas ficticias.

Conexión HTTP real verificada tras habilitar MySQL por `127.0.0.1:3307` y configurar
`.env.local` en el backend: login, perfil, pacientes, expediente e historial
respondieron 200, logout 204 y CORS autorizó `http://localhost:5173`.
El HTTP 500 previo se debía al acceso a MySQL desde el proceso npm; ver la sección
«Backend con npm y MySQL en Docker» de `nutriline-server/DEVELOPMENT.md`.
La comprobación visual anterior usó mocks; no sustituye recorrer el login real
desde el navegador con una cuenta ficticia.

Verificación actual: `npm run build`, `npm run lint` y 340 pruebas en 62
archivos satisfactorias. La comprobación visual anterior de pacientes usó respuestas interceptadas a
500/768/1024/1440 px sin desbordamiento. Persisten avisos de chunks grandes y
dependencias anteriores; el build también avisa de `eval` en el reproductor
completo transitivo de Lottie, aunque esta animación usa `LottieLight` sin
expresiones. La instalación informó 10 vulnerabilidades moderadas; no se aplicaron
actualizaciones forzadas ni se suprimieron avisos.

Alta/edición verificadas además contra la API real con un paciente ficticio nuevo:
201 al crear, 200 al editar y releer, 409 al intentar sobrescribir una versión
anterior y cero consultas creadas. Solo ese paciente de prueba se archivó al
terminar. El formulario se comprobó a 500/768/1024/1440 px sin desbordamiento,
IDs duplicados ni formularios anidados; esa revisión visual no envió datos.

Evaluación completa verificada además contra la API real: 201 al guardar, mismo
ID al reintentar, detalle idéntico y una sola consulta en historial. Se archivó
solo el nuevo paciente ficticio de prueba. El contrato con todas las secciones
capturadas se cotejó entre cliente y servidor, y las pruebas cubren revisión sin
envío, revocación de confirmaciones, exclusiones y respuesta perdida. No se
realizó una nueva revisión visual de consultas: el navegador de escritorio no
estaba conectado a esta sesión. Backend: 108 unitarias, 23 HTTP e2e y 34 pruebas
MySQL aisladas; build y lint correctos.

Ampliación posterior del motor: 127 unitarias backend y 23 HTTP e2e correctas,
además de build/lint en ambos proyectos y 266 pruebas frontend. La comparación
numérica cliente/servidor coincidió en 1,680 escenarios × 47 estados (ambos sexos,
límites de edad y todos los autores). No implica validación clínica independiente.
Se añadieron pruebas de persistencia y prioridad del servidor ante resultados
manipulados, ausencia de recálculo al releer/reintentar y compatibilidad histórica.
El primer intento MySQL quedó bloqueado por Docker Desktop; al reintentarlo con
Docker disponible pasaron las 37 pruebas de integración en `nutriline_test`.
Se verificó persistencia del motor, independencia de valores manipulados del
cliente y relectura/reintento sin recálculo, incluso tras cambiar el nacimiento.
La base de desarrollo y sus credenciales no se modificaron.
La comprobación end-to-end con backend real de este bloque sigue pendiente.
El PDF desde la consulta persistida ya está disponible: se genera en el frontend
con React PDF a partir de los datos guardados, sin almacenar el archivo en el
servidor, como se describe a continuación.

## Archivar pacientes · API

En el expediente activo: **Archivar paciente → Confirmar y archivar paciente**.
Abrir/cancelar el diálogo no envía datos. Usa el endpoint existente
`POST /patients/:patientId/archive` con cuerpo vacío; no requiere migración ni
cambios de backend para archivar. La reactivación también está disponible, como se
describe a continuación.

- Conserva paciente, consultas, menús y acceso a sus PDF. No cancela citas ni
  modifica evaluaciones; deja de ofrecer edición, nuevas consultas y menús.
- Actualiza el expediente con la respuesta confirmada del servidor e invalida
  pacientes, consultas generales, inicio y agenda de la misma cuenta. No borra ni
  invalida el historial clínico para simular el cambio.
- Bloquea doble confirmación y cierre durante el envío. No hay reintentos de
  escritura automáticos. Tras un 401 renovable exige confirmar otra vez.
- Una respuesta perdida/incompleta/no verificable mantiene el resultado incierto:
  permite **Comprobar estado** (GET) o repetir manualmente el archivo del mismo ID,
  idempotente en servidor. Leer aún «activo» no prueba que el envío haya fallado.
  Un cambio de sesión impide aplicar respuestas tardías a otra cuenta.
- Si había un menú en edición, conserva su captura y bloquea nuevos guardados;
  un envío previo incierto conserva únicamente su reintento idéntico para verificarlo.

Build/lint y 333 pruebas en 62 archivos correctos (`npm test -- --maxWorkers=1`).
Revisión visual con respuestas ficticias a 500/768/1440 px:
sin desbordamiento, IDs duplicados ni formularios anidados. Se comprobó cancelar
sin escritura y respuesta perdida seguida de lectura confirmada: un solo POST
interceptado, historial conservado y acciones de creación/edición retiradas.
Esta revisión del archivo no sustituyó un recorrido contra la API/MySQL reales.

## Reactivar pacientes · API

En el expediente archivado: **Reactivar paciente → Confirmar y reactivar paciente**.
Abrir, cancelar o cerrar la revisión no escribe. Envía únicamente la versión
revisada (`expectedUpdatedAt`) a `POST /patients/:patientId/reactivate`.

- Solo el nutriólogo propietario, activo y con perfil, puede reactivar. ADMIN no
  tiene acceso clínico; un ID ajeno responde igual que uno inexistente.
- Reaparece entre activos y recupera edición, nuevas consultas y menús. No cambia
  identidad, historial, evaluaciones, menús existentes ni estados/horarios de citas.
- Un paciente ya activo devuelve su estado sin modificar timestamps. Si sigue
  archivado pero cambió su versión, devuelve 409 sin reactivar. La versión avanza
  al archivar/reactivar, incluso dentro del mismo milisegundo.
- Comparte el manejo de archivo: confirmación única, sin reintentos automáticos,
  caché por cuenta e invalidación de pacientes/consultas/inicio/agenda. Una respuesta
  perdida permite GET de comprobación o repetir la misma reactivación con la versión
  original; leer aún archivado no se presenta como fracaso definitivo del envío.
- No requiere migración. El backend debe ejecutar el código actualizado; reiniciar
  si no usa el proceso de desarrollo con recarga automática.

Verificado con build/lint en ambos proyectos, 340 pruebas frontend (62 archivos,
`npm test -- --maxWorkers=1`), 163 unitarias y 34 HTTP e2e backend, y 70 integraciones
MySQL aisladas. Incluye reactivaciones concurrentes, reintento sin cambio de versión,
conflicto después de otro archivo y conservación exacta de evaluación, menú/revisión
y cita cancelada. No se modificaron datos de desarrollo ni credenciales.
Navegador con respuestas ficticias a 500/768/1440 px, sin desbordamientos ni IDs
duplicados: cancelar no escribió; respuesta perdida y GET confirmaron el estado
con un solo POST interceptado y recuperaron los accesos del expediente. No sustituye
un recorrido con login real; la API local en 3001 no estaba levantada al comprobarla.

## Historial general de consultas · API

`/dashboard/consultas` consulta `GET /consultations`, sin cargar fixtures ni reunir
historiales por paciente en el navegador. Búsqueda por nombre actual del paciente,
motivo e IDs; filtros de activos/archivados y fechas inclusivas en Ciudad de México,
orden reciente/antiguo/paciente y paginación del servidor de cinco registros.

- Las tarjetas cuentan el **conjunto filtrado**, no solo la página: consultas,
  pacientes distintos y consultas de pacientes archivados. No mezclan citas ni menús.
- El nombre y estado son los actuales; abrir una consulta conserva su detalle/PDF
  histórico. El listado no trae notas, evaluación pesada, medidas ni resultados.
- Nueva consulta busca y pagina pacientes activos reales antes de abrir el asistente;
  elegir paciente no escribe. Fallos muestran error/reintento, nunca datos de demo
  ni ceros fabricados; respuestas incompletas/inconsistentes se rechazan.
- Caché por cuenta y filtros, búsqueda con espera de 300 ms y cancelación. Guardar
  consulta o editar identidad invalida el directorio correspondiente.
- Requiere reiniciar la API con el código actualizado de `nutriline-server`.
  No añade migraciones ni modifica consultas existentes.

Verificación del bloque: build/lint en ambos proyectos; backend con 154 unitarias,
33 HTTP e2e y 67 integraciones MySQL aisladas, incluidas ocho del directorio.
Frontend: 317 pruebas correctas en 59 archivos con `npm test -- --maxWorkers=1`.
La ejecución paralela anterior tuvo un timeout de 5 s en una prueba existente
de R24; no se alteró esa prueba ni su límite para hacerla pasar.
Revisión visual con respuestas ficticias a 500/768/1024/1440 px y selector de
pacientes a 500/768/1440 px: sin desbordamiento, IDs duplicados ni formularios
anidados. No envió escrituras ni usó credenciales reales; no sustituye un recorrido
del frontend con login real. La API local ya anuncia la nueva ruta en Swagger.

## Agenda y citas guardadas · API

**Agenda → Nueva cita → paciente activo → horario/motivo → Revisar → Confirmar
y guardar cita**. React Big Calendar con mes/semana/día y listado, búsqueda,
filtros, navegación y selección de espacios/eventos. Shimmers y errores reales;
sin fallback a datos ficticios ante fallos API.

- Citas persistentes independientes de las consultas, R24 y menús. Confirmar,
  reprogramar, cancelar y registrar asistencia/inasistencia son acciones explícitas.
  La asistencia nunca crea una consulta. Sin recordatorios, avisos ni fotos.
- Captura/visualización en zona del navegador declarada. Se guardan UTC, hora
  local y zona IANA; el servidor rechaza discrepancias y horarios DST ambiguos.
  Fecha futura al crear/reprogramar, duración entera 5–480 minutos y fin el mismo
  día. Motivo requerido; notas opcionales. Sin temporizador de consulta.
- El servidor serializa escrituras por profesional y verifica cruces contra
  todas las citas programadas/confirmadas, aunque estén ocultas por filtros o sean
  de otro paciente. Permite horarios contiguos. Versión/ficha obsoleta devuelve 409
  sin sobrescribir. Aislamiento por propietario; ADMIN no hereda acceso clínico.
- Selección de paciente con búsqueda/paginación reales. Paciente archivado permite
  lectura y cancelación de cita activa, no creación/reprogramación/confirmación
  ni asistencia nueva. Las transiciones terminales cierran edición.
- Revisar no envía; volver conserva campos y revoca la revisión. Guardados
  inciertos bloquean edición/cierre del diálogo y solo permiten reenviar exactamente
  la misma operación/referencia idempotente. No hay reintento automático ni respaldo
  de borradores tras recargar/salir; la sesión vencida sigue redirigiendo a login.
- El calendario carga todas las páginas o muestra un error, nunca una lista
  parcial presentada como completa. Intervalos API de hasta 63 días; límite visible
  de 10 000 citas por periodo en el cliente, pidiendo acotarlo si se supera.

Migración aditiva `20261119100000_appointments` aplicada en desarrollo después
de pasar las **48 pruebas MySQL aisladas**, incluidas seis de agenda. Build/lint
de ambos proyectos, 297 pruebas frontend, 142 unitarias backend y 29 HTTP e2e.
Flujo real en navegador: login → crear → confirmar → reprogramar → recargar y
releer → cruce rechazado 409 → cancelar. Cero consultas nuevas. Cita ficticia
conservada `ba65d57b-aef7-40f4-902b-efa43bb6ecb6`, cancelada versión 4; no se
tocaron datos clínicos ajenos. Revisión del diálogo a 500/768/1440 px y las cuatro
vistas a 500 px sin desbordamiento de página. Contrato/límites:
`nutriline-server/APPOINTMENTS.md`; logs `/tmp/opencode/appointments-*`.

## Menús diarios guardados · API

En el expediente: **Menús diarios → Nuevo menú diario → Revisar antes de guardar
→ Confirmar y guardar menú**. Captura independiente del R24 y de las consultas,
sin copia automática de alimentos, nutrientes, equivalencias ni resultados.

- Lista paginada por paciente, detalle, edición con nueva revisión e historial
  inmutable. Los cambios simultáneos/ficha obsoleta responden 409 sin sobrescribir.
  Las capturas permanecen en pantalla hasta que el usuario decide descartarlas.
- Conserva cantidades originales, indicaciones, sustituciones, recomendaciones,
  seguimiento y filas excluidas como borradores, sin presentarlas como indicaciones.
  Solo tiempos incluidos requieren preparaciones completas. Hasta 50 filas por
  tiempo y 80 KB de captura; exceso rechazado, nunca truncado silenciosamente.
- Guardar requiere confirmación explícita. Una respuesta perdida o no verificable
  bloquea edición y permite solo el mismo payload/referencia idempotente. No hay
  reenvío automático. Salir/recargar descarta la captura local; no hay recuperación
  de borradores después de desmontar. La próxima revisión no agenda una cita.
- Cada revisión conserva nombre/nacimiento del paciente y cuenta responsable al
  guardar. El nombre mostrado que se capture manualmente no acredita identidad.
  Archivo del paciente permite leer, no crear/editar. ADMIN no hereda acceso clínico.
- **Ver PDF del menú guardado** usa una revisión persistida, no el formulario ni
  la ficha actual. Copia identificada con ID/revisión; visor/descarga/impresión
  comparten Blob. No almacena el archivo en el servidor ni equivale a aprobación
  clínica. PDF de demo/captura sigue siendo un borrador independiente.
- El autorrelleno de desarrollo solo completa vacíos; conserva filas/exclusiones
  y no revisa, guarda ni exporta automáticamente. Sin nuevas dependencias ni fotos.

**Activado y verificado:** el reintento con Docker disponible pasó las 42 pruebas
MySQL aisladas, incluidas las cinco de menús. Después se regeneró Prisma y se
aplicó únicamente la migración pendiente `20261119090000_daily_menus` en desarrollo,
con la configuración local existente. Se detuvo la API Docker antigua para
arrancar la API actualizada con npm en 3001. No se repitió el seed de desarrollo
ni se reemplazaron credenciales ni se borraron volúmenes. Contrato y procedimiento:
`nutriline-server/MENUS.md`.

Verificados build/lint de ambos proyectos, 289 pruebas frontend, 138 unitarias
backend y 27 HTTP e2e (guards/validación reales, persistencia simulada).
Revisión visual con respuestas ficticias interceptadas a 500/768/1440 px del
editor y PDF, sin desbordamientos. Revisar no envía; confirmar envía una escritura
interceptada. Además, se verificó en navegador contra la API/MySQL reales:
login con cuenta de desarrollo existente → paciente ficticio nuevo → revisión
sin escritura → menú revisión 1 → edición/revisión 2 → historia intacta → PDF
de revisión 2 (15 947 bytes, mismo Blob) → recarga y relectura persistida. El
paciente siguió con cero consultas. Los registros ficticios de esta comprobación
se conservaron como evidencia; no se tocaron otros expedientes. Evidencia de
integración: `/tmp/opencode/menus-integration-retry.log`.

## PDF desde la consulta guardada · API

En **Expediente → abrir consulta → Ver PDF de consulta guardada** puedes
previsualizar, descargar o imprimir el mismo documento. El PDF se genera
localmente desde la respuesta persistida de esa consulta: no guarda un archivo
en el servidor, no modifica registros y no toma datos del formulario activo.

- Exporta nombre/nacimiento históricos, contexto, síntomas, notas, medidas,
  bioquímica transcrita, R24, hábitos, actividades, métodos e interpretaciones.
  No usa la ficha actual del paciente ni atribuye firma a la cuenta que descarga.
- Usa exclusivamente los resultados persistidos del servidor: versión, fecha,
  catálogo, hash de entradas, métodos y estados. No ejecuta cálculos para el PDF.
  Las coordenadas del somatotipo también son las guardadas. Subtotales del R24
  permanecen separados de totales completos, y ausencia no se transforma en cero.
- Las consultas ampliadas anteriores sin motor de servidor exportan su
  instantánea histórica del cliente, identificada como no verificada por servidor.
  Las consultas de contrato mínimo exportan solo lo guardado, con ID del paciente
  y sin inventar nombre, nacimiento ni secciones clínicas adicionales.
- Versiones desconocidas, resultados incompletos/duplicados o incoherentes con
  exclusiones bloquean la generación, sin presentar un reporte parcial como completo.
  Los borradores excluidos no se exportan como hallazgos. No incluye menú ni cita.
- La copia lleva **CONSULTA GUARDADA**, identificador y procedencia; no se etiqueta
  como borrador sin guardar, pero conserva advertencias de datos ficticios, sin
  firma, aprobación clínica ni prescripción. Los PDF abiertos durante la captura
  continúan siendo borradores locales, independientes del registro persistido.
- Visor, descarga e impresión comparten un Blob. Se libera al cerrar/desmontar;
  una generación tardía se descarta. Errores permiten reintentar la misma copia
  sin modificar la consulta; móvil ofrece apertura en otra pestaña y texto accesible.

Implementación: `SavedConsultationPdf/`, modelo de presentación sin cálculos y
reutilización de `ReportPdfPreview/` y `PdfReportDocument/`. Sin dependencias nuevas.
Verificado con 276 pruebas, build/lint y generación real de un PDF multipágina
con notas extensas. Revisión visual con cuenta/respuesta ficticias interceptadas
a 500/768/1024/1440 px, sin desbordamientos; ninguna escritura API enviada y sesión
visual descartada. No sustituye la comprobación contra una consulta de la API real.

## Autorrelleno para desarrollo

Con `npm run dev`, la evaluación inicial y Nueva consulta muestran una barra
**Modo desarrollo** por sección. **Rellenar campos vacíos** añade ejemplos
ficticios para probar la interfaz; después debes revisar y continuar manualmente.

- Conserva campos capturados, incluso valores inválidos: no sustituye validaciones.
- Respeta declaraciones de ausencia y tiempos del R24 sin consumo.
- Añade preparaciones/alimentos y una actividad solo cuando sus listas están vacías;
  nunca completa ni reemplaza filas existentes ni duplica ejemplos al repetir.
- No mezcla ejemplos con determinaciones bioquímicas parcialmente capturadas.
- No confirma pasos, guarda, persiste ni envía información. Las ediciones siguen
  invalidando las confirmaciones dependientes.
- La barra, las acciones y sus ejemplos se excluyen del JavaScript de producción
  mediante `import.meta.env.DEV`; no aparecen con `npm run build` + `npm run preview`.

Implementación en `src/components/DevFormTools/`, sin hooks globales ni stores nuevos.

En modo demo, el login sigue la paleta de Stitch y usa `react-icons/lu` y Plus Jakarta Sans
alojada localmente. Permite mostrar/ocultar la contraseña. El envío y la
recuperación solo muestran avisos de vista previa: no autentican, no envían
credenciales ni las guardan en almacenamiento persistente. No hay lógica de pagos.

## Funciones de demostración: pacientes

Con `VITE_DATA_SOURCE=demo`, desde el login usar **Explorar pacientes de demostración**, o abrir
`http://localhost:5173/dashboard/pacientes`. `/login` vuelve al acceso. Estas rutas son
solo navegación visual: no hay sesión, permisos simulados ni protección de rutas.

### Navegación y alojamiento

React Router usa `BrowserRouter` en `src/main.tsx`. Las rutas se declaran en
`src/components/Application/Application.tsx`, sin leer hashes ni condicionales
por pantalla. Los enlaces usan `Link`/`NavLink` y el layout comparte un `Outlet`.

| Ruta                                              | Vista                                                 |
| ------------------------------------------------- | ----------------------------------------------------- |
| `/`                                               | Portada pública con información y contacto de muestra |
| `/registro`                                       | Vista previa de registro sin envío ni guardado        |
| `/login`                                          | Inicio de sesión (real en modo API)                   |
| `/dashboard`                                      | Redirección a `/dashboard/inicio`                     |
| `/dashboard/inicio`                               | Resumen del espacio clínico de demostración           |
| `/dashboard/agenda`                               | Calendario y citas de demostración, solo en memoria   |
| `/dashboard/consultas`                            | Historial general con búsqueda, filtros y paginación  |
| `/dashboard/consultas/:consultationId`            | Detalle de una consulta de demostración               |
| `/dashboard/pacientes`                            | Directorio con layout compartido                      |
| `/dashboard/pacientes/nuevo`                      | Formulario y revisión de registro (sin guardado)      |
| `/dashboard/pacientes/:patientId`                 | Expediente e historial de demostración                |
| `/dashboard/pacientes/:patientId/editar`          | Edición y revisión de cambios sin guardado            |
| `/dashboard/pacientes/:patientId/consultas/nueva` | Nueva consulta y revisión sin guardado                |
| Cualquier otra                                    | Página no encontrada                                  |

`npm run build` genera la portada de `/` en `dist/index.html`, con el
contenido, los metadatos sociales y los datos estructurados disponibles desde
el HTML inicial, sin descargar el JavaScript del espacio clínico. Las demás
rutas usan `dist/app.html` como fallback y llevan
`noindex`. Esto ya está configurado para Vercel y `npm run preview`. Ejemplo
para Nginx sirviendo `dist`:

```nginx
location = / {
    try_files /index.html =404;
}
location / {
    try_files $uri /app.html;
}
```

Si se publica una API en el mismo dominio, configurar `/api/` por separado
antes del fallback; sus errores no deben devolver el HTML del frontend.
La pantalla 404 de React Router es visual: con un fallback estático la respuesta
HTTP normalmente será 200, no un 404 del servidor.

Para indexar la portada en producción, configura `VITE_PUBLIC_SITE_URL` con el
origen HTTPS real, sin rutas (por ejemplo `https://nutri.example`, solo como
referencia). El build añadirá la URL canónica y generará `sitemap.xml`, enlazado
desde `robots.txt`. Sin dominio configurado, en modo `demo` y en previews de
Vercel, la portada lleva `noindex` y no se publica el sitemap. Sustituye el correo
de muestra antes de usar la portada como canal real de contacto.

- Layout con menú lateral y menú accesible en móvil.
- Directorio inspirado en Stitch: tabla en escritorio y tarjetas en pantallas pequeñas.
- 13 pacientes sintéticos (10 activos y 3 archivados), sin datos de producción.
- Búsqueda por nombre sin acentos, correo y teléfono; filtros de estado,
  orden por registro/nombre/última consulta y paginación de cinco registros.
- Controles desplegables para previsualizar carga, vacío y error. No representan
  solicitudes de red ni borran los datos ficticios.
- Registro abre el formulario de demostración y Ver expediente abre la ficha del
  paciente. Inicio, Consultas y Agenda están disponibles en demostración.

Los datos están aislados en `src/components/Patients/demoPatients.ts`; no se
modificó el PHP ni se conectó la API. La búsqueda usa Informed y la lógica de
cada vista vive en sus hooks locales, sin nuevos hooks globales. La agenda usa
su propio store Zustand solo en memoria para conservar cambios al navegar.

## Inicio

`/dashboard/inicio` adapta la referencia visual de Stitch al layout compartido,
con saludo, accesos inmediatos, tarjetas de resumen y actividad reciente.
Es el destino de `/dashboard` y de la marca Nutriline; el enlace del login
**Explorar pacientes de demostración** conserva su acceso explícito al directorio.

- Registrar paciente y Buscar paciente enlazan a pantallas disponibles, sin
  simular acciones ni duplicar la búsqueda del directorio en un modal.
- Los indicadores se calculan de los mismos fixtures de pacientes y expedientes:
  10 activos de 13 pacientes (3 archivados), 12 consultas registradas en total
  y 2 pacientes activos sin primera consulta. No son estadísticas de producción.
- La actividad muestra los cuatro pacientes con consulta más reciente, una sola
  entrada por paciente, ordenados por instante. Cada entrada abre su expediente.
  Se indica que los horarios corresponden a Ciudad de México.
- La fecha del escenario (05/11/2026) es fija y está etiquetada como demostración;
  no se presenta como la fecha actual ni se inventan estados “completada”,
  sincronización, tendencias o tiempos relativos.
- Abrir agenda enlaza al calendario disponible. El resumen histórico no mezcla
  las citas de demostración con consultas ya realizadas ni cambia sus indicadores.

`src/components/WorkspaceHome/workspaceOverview.ts` concentra los cálculos puros
del resumen. `SummaryCard` es presentacional y se reutiliza para los indicadores.
No hay solicitudes, persistencia ni cambios en los datos de demostración.

## Agenda de citas

`/dashboard/agenda` usa **React Big Calendar (MIT)** y `date-fns` (MIT), sin
FullCalendar, funciones Premium ni servicios externos. El motor de calendario y
su CSS se cargan bajo demanda; el diseño propio y las adaptaciones salvia usan
CSS Modules. Las vistas disponibles son mes, semana y día, con un listado propio
del mes seleccionado. En móvil se inicia con listado; elegir mes/semana mantiene
el desplazamiento horizontal dentro del calendario, sin desbordar la página.

- Seis citas ficticias se anclan al día local al iniciar la aplicación; no se
  derivan del historial clínico. Estados: programada, confirmada, asistió, no
  asistió y cancelada. Texto/leyenda además de color para distinguirlos.
- Navegación anterior/siguiente/Hoy, selector de fecha, búsqueda sin acentos por
  paciente/ID/motivo y filtro de estado. El listado corresponde al mes seleccionado,
  no a todas las fechas. Los eventos del calendario admiten teclado y hay listado
  alternativo con botones accesibles.
- Nueva cita usa Informed y admite solo pacientes activos del directorio. Requiere
  inicio futuro, duración entera entre 5 y 480 minutos y motivo (máximo 500
  caracteres). Notas opcionales (máximo 2000). La cita debe terminar el mismo día;
  se permiten horarios contiguos, no solapados. No hay horarios de apertura fijados
  ni validación de disponibilidad de varios profesionales.
- Seleccionar un espacio propone horario/duración; en mes se proponen 09:00 y
  60 minutos del día seleccionado. La propuesta siempre pasa por el formulario y
  sus validaciones, incluso al seleccionar un día pasado.
- Los conflictos se comprueban contra **todas** las citas programadas/confirmadas,
  no contra las filtradas; se vuelve a validar al aplicar. Reprogramar conserva
  el ID y excluye la propia cita del cálculo de cruces. No hay drag-and-drop.
- Confirmación, cancelación, asistencia e inasistencia requieren revisión explícita.
  No se puede marcar asistencia antes del inicio; canceladas/asistidas/no asistidas
  quedan de solo lectura y conservan el registro. Cancelar libera el horario.
- Preparar consulta abre el flujo existente del paciente, **sin** registrar consulta,
  copiar mediciones, marcar asistencia ni cambiar la cita automáticamente. La cita
  no queda vinculada a una consulta persistida: falta el contrato de backend.
- Las fechas se capturan en la **zona IANA del navegador**, indicada en pantalla,
  y el store conserva instantes ISO/UTC. No se impone silenciosamente Ciudad de
  México. Cambiar la zona del navegador cambia su representación. Se rechazan horas
  locales inexistentes/ambiguas por cambio horario; duración calculada en minutos
  reales. La zona fija del consultorio y múltiples zonas configurables quedan pendientes.

`src/components/Agenda/agendaStore.ts` mantiene cambios con Zustand sin middleware
de persistencia: navegar conserva la agenda durante la sesión de la página y
recargar reinicia los ejemplos. No hay localStorage, API, notificaciones, invitaciones,
sincronización, recurrencias ni integración con calendarios externos. Aplicar una
cita **no equivale a guardar** y la interfaz lo declara explícitamente.

La próxima revisión del menú sigue siendo solo texto para el PDF y no crea citas.
El registro de un paciente aún no crea un ID, por lo que su control de programación
continúa deshabilitado hasta que exista guardado real. El calendario no añade
pagos, suscripciones, restricciones comerciales ni cronómetro clínico.

Verificación: tests de cruces, fechas, pacientes activos, reprogramación y estados,
formularios, navegación y acceso por teclado al calendario. Con React 19, la
dependencia transitiva `uncontrollable` puede emitir un aviso de JSX antiguo en
desarrollo; no se parchea ni se oculta. jsdom también puede advertir que no interpreta
algún CSS cargado por el calendario. Las pruebas y el calendario en navegador
funcionan; estos avisos no equivalen a errores de guardado ni solicitudes de API.

## Historial general de consultas

`/dashboard/consultas` reúne las mismas 12 consultas sintéticas de los expedientes,
sin crear fixtures independientes. Permite:

- Buscar por nombre sin acentos, motivo, ID de paciente o ID de consulta.
- Filtrar por pacientes activos/archivados y fechas Desde/Hasta inclusivas,
  interpretadas como días de Ciudad de México. Un intervalo invertido se explica
  en pantalla en lugar de mostrar resultados engañosos.
- Ordenar por instante reciente, antiguo o nombre del paciente y paginar de cinco
  en cinco. Búsqueda y filtros reinician la página; Restablecer limpia los controles.
- Abrir `/dashboard/consultas/:consultationId` para ver exactamente ese registro,
  con motivo, notas, mediciones e IMC numérico, y enlazar al expediente del paciente.
  Un ID desconocido muestra “Consulta no encontrada”. El historial de archivados
  se conserva visible, sin habilitar consultas nuevas.
- Elegir un paciente activo en **Nueva consulta** y continuar al formulario ya
  existente. No hay guardado, solicitudes ni creación real de registros.
- Revisar estados simulados de carga, vacío y error mediante controles de
  demostración. Los indicadores superiores siempre describen el fixture completo,
  no las filas filtradas ni el estado simulado.

La tabla se convierte en tarjetas en pantallas pequeñas. No se inventan estados
clínicos como “completada” ni se confunde el historial con citas programadas.
El detalle reutiliza `ConsultationDetail`. Los selectores dentro de un diálogo
mantienen su popup en él para que elegir una opción no cierre la ventana y su
control está registrado con Informed para enfocar correctamente errores.

Se estabilizó el repintado SVG del login: los dos iconos de visibilidad conservan
sus nodos y tamaño al alternar, con un solo icono visible. Los adornos del campo
se centran sin `translateY` para evitar posiciones fraccionarias.

## Registro de pacientes

`/dashboard/pacientes/nuevo` inicia la modernización de la evaluación original de
`ProyectoDietas/Nutriologo/NuevoPaciente.php`, no solo del contrato reducido de la
API. Incluye nombre y nacimiento obligatorios, correo/teléfono/ocupación opcionales,
foto local, género, nacionalidad, motivo y los 18 signos/síntomas del original.
No incluye cronómetro ni controles de pago. **No es aún la evaluación completa.**

La navegación presenta las seis secciones: Datos del paciente, Antropometría,
Bioquímica, Recordatorio de 24 horas, Hábitos y Fórmulas/reportes. Datos del
paciente permite capturar y revisar; Antropometría permite capturar 38 medidas
originales más el supraespinal específico y calcular IMC, índices cintura/cadera y
cintura/talla y somatotipo Heath–Carter con proyección X/Y. Bioquímica ofrece las diez
determinaciones de química sanguínea, valor/unidad/referencia del informe y resultado
manual, con revisión sin guardado. R24 captura cinco tiempos con preparaciones,
alimentos, cantidades y unidades. Hábitos ofrece entrevista y actividades dinámicas;
Fórmulas/reportes selecciona métodos, calcula resultados dependientes de datos y
abre vistas previas locales. No todos los métodos históricos están activados:
los que necesitan revisión clínica o trazabilidad permanecen sin resultado.
Ver [docs/EVALUACION-INICIAL.md](docs/EVALUACION-INICIAL.md) para alcance y origen.

La evaluación inicial ahora avanza por pasos: nombre/nacimiento → peso/talla →
química sanguínea → R24 → Hábitos → Fórmulas/reportes. **Continuar** valida con Informed y enfoca el primer error;
no obliga a capturar las 38 medidas ni los diez análisis. Las fórmulas sin sus
dependencias permanecen sin resultado. Se puede declarar mediciones/estudios no
realizados o no disponibles, sin ceros ni normalidad inferida. Bioquímica necesita
al menos un valor con unidad, o declaración explícita de ausencia del estudio.
La barra cuenta secciones confirmadas, no campos ni registros guardados; hoy su
máximo alcanzable es 6/6. Esto confirma revisión en demostración, no aprobación
clínica, guardado ni creación de expediente. No hay botón de guardado ficticio.

El indicador sustituye el menú lateral: en escritorio muestra círculos conectados,
checks en pasos completados y un punto en el actual. En móvil (hasta 800 px) usa
una franja compacta con número, nombre, progreso circular y selector «Ver pasos»
para volver a secciones habilitadas. Anterior/Continuar permanecen al pie del
formulario, donde Continuar valida; el indicador nunca permite saltarse requisitos.

Se puede volver a pasos completados sin perder datos. Editar un paso revoca su
confirmación y las posteriores, pero **no borra sus borradores**. Deben validarse
otra vez con Continuar. La revisión de datos no confirma ni avanza el paso.
La navegación (`AssessmentNavigation`) y acciones (`AssessmentStepActions`) son
presentacionales y reutilizables, sin dependencia de rutas o datos de pacientes.
Nueva consulta usa también seis pasos, con sus propias fechas, motivo, signos y
síntomas y notas. Comparte la antropometría completa, Bioquímica, R24, Hábitos,
Fórmulas y reportes locales. No se copian mediciones ni resultados antiguos para
completar fórmulas y no se vuelve a registrar al paciente.

La fecha usa un campo nativo `date` (su presentación depende del idioma del
navegador) y conserva `YYYY-MM-DD`, sin convertir el cumpleaños a un instante.
Las validaciones locales revisan obligatoriedad, calendario, fechas futuras,
longitudes y formato básico del correo. No sustituyen la validación del servidor.

**Revisar datos** abre un diálogo con los valores normalizados de los datos iniciales
y permite volver al formulario sin perderlos. No finaliza la evaluación. Cambiar
de sección conserva también los campos, la foto y las selecciones porque el
formulario Informed de cada sección permanece montado una vez abierto (Hábitos y
Fórmulas se montan al llegar por primera vez). La revisión de datos
iniciales no incluye ni valida Antropometría; sus resultados se consultan en su
propia sección. No existe guardado todavía: los datos
no salen del componente ni se añaden al listado. Cancelar o abandonar la vista
descarta el formulario, sin persistencia en navegador ni solicitudes a la API.
Usar exclusivamente datos ficticios durante esta etapa. La edición también es de demostración.

### Bioquímica reutilizable en evaluaciones y consultas

`BiochemistryFields` se conecta a cualquier formulario Informed mediante el espacio
`biochemistry`, sin formulario anidado ni store global. `BiochemistryReview` presenta
el mismo modelo en ambos flujos. Ambos usan `Biochemistry` como contenedor
independiente por paso, sin formularios anidados. Fecha de muestra y laboratorio son opcionales, sin copiar
resultados anteriores ni modificar las consultas de demostración.

Un valor capturado requiere su unidad; las referencias e interpretaciones manuales
pueden quedar pendientes. Las referencias del PHP se conservan como trazabilidad,
no se precargan ni generan diagnósticos. No se convierte un campo vacío en cero.
Biometría hemática, orina, agregar/quitar estudios e impresión siguen pendientes.
El backend aún no admite estos datos; no hay solicitudes ni guardado simulado.

### R24 reutilizable en evaluaciones y consultas

`RecallFields` y `RecallReview` comparten el modelo `recall` de Informed, sin
formularios anidados ni estado global. Se agregan/quitan preparaciones y alimentos
por desayuno, primera colación, comida, segunda colación y cena. Quitar filas requiere
confirmación. Cada tiempo debe declarar consumo, no consumo o información ausente;
también se puede declarar todo el recordatorio no realizado/no disponible.
Estas declaraciones excluyen el borrador de revisión/cálculos sin borrarlo.

Se conservan las 24 columnas originales. El catálogo local es solo un subconjunto
de seis referencias de `nutrilinedb.sql`, **histórico y sin validación clínica**;
la captura libre no inventa nutrientes. Los aportes se escalan respecto a la cantidad
original, únicamente con nombre y unidad coincidentes, sin equivalencias inventadas.
Un subtotal conocido no se presenta como total diario si hay alimentos o tiempos
desconocidos. La segunda columna Azúcar, índices/carga glicémicos y las unidades
ambiguas no se suman. El catálogo completo, su validación y la API siguen pendientes.

### Hábitos y fórmulas reutilizables

`HabitsFields`/`HabitsReview` conservan preferencias/rechazos, comidas, minutos por
comida, vasos de agua, horas de sueño, nivel de actividad declarado y actividades
de un día con duración/unidad. La búsqueda incluye seis referencias históricas de
demostración; existe captura libre con MET y fuente opcionales. Sin MET/fuente no
se calculan aportes, pero sí se conserva la actividad. No se convierten vasos a ml.
Cada aporte es MET × 0.0175 × kg × minutos: se suman kcal y MET·min, no los MET
de actividades distintas. No es gasto total diario ni gasto neto de ejercicio.

`FormulaFields`/`FormulaReview` usan los datos de la evaluación confirmada o de la
consulta actual. El sexo utilizado por la ecuación y la población se eligen
explícitamente; no se deducen del género. La edad usa fechas calendario.
Se ofrecen Mifflin simplificada, Harris-Benedict original y Schofield/FAO;
composición Deurenberg, Lean, Durnin-Womersley/Siri y Brozek, masa ósea Rocha,
residual Wurch y componente por diferencia. Cada resultado explica datos, unidades
y límites. El consumo R24 solo usa totales completos, no subtotales conocidos.
La diferencia es consumo menos gasto, con su signo correcto y sin diagnóstico.

Valencia, IOM como TMB, Garrow, Faulkner, Yuhasz y multiplicadores de estrés no
verificados se conservan visibles sin cálculo automático. IOM es EER, no TMB;
Siri convierte densidad en grasa, no estima densidad por sí solo. Las
interpretaciones de grasa e IMC son manuales y opcionales. Todos los métodos
siguen sujetos a validación clínica; no se consideran aprobados para uso real.

Los reportes completo, antropométrico y alimentario tienen vista previa PDF real,
descarga e impresión local, siempre marcados como borrador. El reporte alimentario
presenta R24, no un plan prescrito. No se guarda en el expediente ni se envían datos.
Editar una sección revoca su confirmación y todas las posteriores, sin borrar
borradores ni selecciones.

### PDF y vista previa

En el último paso de evaluación inicial y Nueva consulta están disponibles:

- **Ver reporte completo de evaluación:** contexto confirmado, mediciones, resultados,
  bioquímica, R24, hábitos, métodos y dependencias.
- **Ver reporte de antropometría:** medidas, índices, composición y somatocarta.
- **Ver reporte alimentario (R24):** consumo declarado, nutrientes, hábitos y energía;
  **no** es un menú diario ni una dieta prescrita.

`@react-pdf/renderer` genera texto seleccionable en A4, con encabezado, numeración,
colores salvia y Plus Jakarta Sans local. El motor se carga bajo demanda en un
chunk independiente. El modelo está en `PdfReportDocument/reportModel.ts` y los
estilos PDF en `pdfReportStyles.ts`: React PDF no interpreta CSS Modules. El visor
y sus controles web sí usan CSS Modules.

`ReportPdfPreview` crea un único Blob por apertura. El visor nativo del navegador,
**Descargar PDF**, **Abrir PDF en otra pestaña** e **Imprimir** usan ese mismo archivo;
no se generan versiones diferentes para pantalla e impresión. Las URLs temporales
se liberan al cerrar y se descartan generaciones tardías. Ante errores se ofrece
reintento y contenido textual accesible. En móvil se prioriza abrir o descargar el
PDF; la impresión depende de las capacidades del navegador y dispone de alternativa
en otra pestaña. No se simula que la impresión haya terminado.

Los reportes usan pasos previamente confirmados y validan las fórmulas actuales
antes de abrir. Ausencias explícitas excluyen sus borradores; no se inventan ceros,
normalidad, referencias clínicas, firma ni cédula. Descargar un archivo no guarda
la evaluación ni equivale a aprobación clínica. Se solicitan únicamente los assets
locales del motor/fuentes, no APIs ni servicios de PDF externos.

### Menú diario · Captura independiente

En el último paso, debajo de la revisión de fórmulas, abre **Menú diario · Captura
y PDF**. Es un formulario independiente disponible en evaluación inicial y Nueva
consulta: no requiere resultados de ecuaciones ni modifica el R24.

- Fecha del menú obligatoria y al menos un tiempo incluido. Los cinco tiempos
  requieren indicar explícitamente si se incluyen o no (no equivale a «no consumido»).
- Preparaciones/alimentos dinámicos con nombre, cantidad positiva (punto o coma
  decimal) y unidad. No se infieren ingredientes, equivalencias, nutrientes ni metas.
- Horarios, nombre mostrado del profesional, indicaciones, sustituciones manuales,
  recomendaciones y próxima revisión opcionales. La próxima revisión no puede ser
  anterior al menú y no agenda una cita.
- Excluir un tiempo conserva sus filas, pero las omite de validación y del PDF.
  Quitar una preparación requiere confirmación.
- **Revisar PDF del menú diario** valida y abre una instantánea del documento real.
  Volver a editar conserva los datos; reabrir regenera el documento actualizado.
  Vista previa, descarga e impresión usan el mismo Blob y las URLs se liberan al cerrar.
- El autollenado es solo de desarrollo, respeta capturas y exclusiones, no duplica
  filas ni confirma, avanza, exporta o guarda automáticamente.

El PDF del menú conserva encabezado, bloques por comida, cantidades, indicaciones,
sustituciones, seguimiento y paginación. No añade somatocarta ni resultados clínicos.
El profesional se muestra solo si se captura; no se inventan cédula, firma ni logotipo.
Todo sigue marcado **BORRADOR · DATOS FICTICIOS · SIN GUARDAR**: la funcionalidad de
captura está disponible, pero no produce una prescripción clínica aprobada.

Volver a otros pasos conserva este borrador. Las seis confirmaciones corresponden
solo a la evaluación: no confirman el menú. Cambiar de paciente en Nueva consulta
reinicia la captura; salir/recargar la pantalla la descarta. No hay API, persistencia
ni cambios al historial, y nunca se convierte el R24 en dieta.

Las pruebas incluyen generación real de los tres PDF y notas largas multipágina.
Para guardar copias de prueba ficticias, ejecutar con `PDF_REVIEW_DIR` apuntando a
una carpeta existente; sin esa variable las pruebas no escriben documentos.

## Expediente del paciente

Desde el listado, **Ver expediente** abre `/dashboard/pacientes/:patientId`,
por ejemplo `/dashboard/pacientes/DEMO-001`. Presenta los datos personales del
directorio junto con nacimiento, ocupación e historial sintético. Un ID que no
existe muestra “Paciente no encontrado” y un enlace para volver al listado.

- Las consultas se ordenan por instante descendente y se paginan de dos en dos.
  Fecha, hora e identificador distinguen las consultas del mismo día.
- Los horarios se muestran explícitamente en Ciudad de México. Nacimiento
  permanece como fecha sin zona horaria; las edades se señalan como ejemplos
  al 05/11/2026, no como un cálculo actualizado automáticamente.
- Al seleccionar una consulta se muestran su motivo, notas, peso, talla,
  cintura/cadera opcionales e IMC numérico, sin diagnósticos ni clasificaciones.
- Si no hay consultas, no se inventan mediciones. Si un dato opcional falta,
  aparece “No registrada” o “Sin especificar”, nunca un cero sustituto.
- Un paciente archivado conserva su historial visible; Nueva consulta queda
  deshabilitada con explicación. Archivar/reactivar muestran avisos de próximas
  etapas, sin modificar datos. Editar y Nueva consulta abren sus formularios.

Los fixtures están en `src/components/PatientRecord/demoPatientRecords.ts`,
separados de la presentación. El IMC se calcula únicamente al construir esos
ejemplos; cuando se conecte la API se usará el resultado del servidor.
No se creó un store ni se añadieron hooks globales para una vista de solo lectura.

## Edición del paciente

**Editar paciente** abre `/dashboard/pacientes/:patientId/editar` con nombre,
nacimiento, ocupación, correo y teléfono precargados. Registro y edición reutilizan
`src/components/PatientFields/` y las mismas validaciones del contrato del backend.

- Nombre y nacimiento son obligatorios. Correo, teléfono y ocupación pueden
  dejarse vacíos: en la revisión quedan como “Sin especificar”.
- **Revisar cambios** compara el valor actual con el propuesto, destacando los
  cambios. El nombre y los opcionales se recortan; el correo se normaliza a
  minúsculas. Si no hay diferencias efectivas, aparece un aviso sin abrir revisión.
- Volver al formulario o cerrar la revisión conserva lo escrito. Cancelar o salir
  descarta los cambios; volver a entrar carga los datos originales del fixture.
- La fecha de nacimiento sigue siendo `YYYY-MM-DD`, sin conversión horaria.
- Se pueden revisar datos de pacientes archivados, sin reactivarlos. Un ID
  desconocido muestra “Paciente no encontrado”, sin formulario.

Esta pantalla no hace solicitudes, no persiste información, no modifica el
directorio y no cambia consultas, mediciones ni estado de archivo del paciente.

## Nueva consulta

Desde un expediente activo, **Nueva consulta** abre un asistente de seis pasos:

1. Datos de consulta: ficha de referencia sin edición, horarios de consulta y
   mediciones, motivo (hasta 500 caracteres), 18 signos/síntomas opcionales y notas
   (hasta 10000 caracteres).
2. Antropometría: las 38 medidas originales más supraespinal; IMC, índices y
   somatotipo. Peso/talla esenciales si se capturan mediciones; el resto es opcional.
3. Bioquímica.
4. Recordatorio de 24 horas.
5. Hábitos.
6. Fórmulas y revisión: selección de métodos y reportes de antropometría y R24.

Los pasos usan los mismos componentes y validaciones que la evaluación inicial,
con formularios Informed independientes. Admiten declaraciones de ausencia sin
reemplazar datos por cero. Las medidas aceptan punto o coma según el módulo
compartido; esto aún no implica compatibilidad de persistencia con la API.

Los horarios se validan y muestran en la zona del dispositivo, indicada en pantalla.
La fecha de referencia de fórmulas se declara por separado; no se toma de consultas
anteriores. La ficha no se registra de nuevo y los estudios empiezan vacíos.

**Revisar consulta** abre el resumen de los seis pasos confirmados. Los reportes
usan sus últimas instantáneas confirmadas, sin clasificación clínica automática ni
dieta prescrita. Editar un paso revoca su confirmación y las posteriores, conservando
los borradores y bloqueando el acceso hasta reconfirmarlos. El autorrelleno dev
no confirma ni avanza pasos.

No hace solicitudes, guarda ni altera el historial. Volver conserva los valores;
cancelar, salir o cambiar de paciente los descarta, incluso si React reutiliza la
ruta. Pacientes archivados o inexistentes no pueden abrir la captura por URL directa.
`ConsultationWizard` coordina el flujo con un hook local, sin estado global nuevo.

## Dependencias y ejecución

```sh
npm ci
npm run dev
```

Usar Node 24.22.2 (el mismo runtime de las verificaciones del backend).
Zustand gestiona la agenda en memoria. No se crean stores para formularios locales
ni hooks compartidos por anticipación.
Los formularios usan Informed; no crear Redux ni Context API para estado de la aplicación.
Convenciones completas: [AGENTS.md](AGENTS.md).

## Componentes disponibles

- Campos Informed: `Input`, `Textarea`, `Checkbox`, `RadioGroup`, `Toggle`,
  `Select`, `DatePicker` e `InputFile`.
- Auxiliares: `Message`, `Portal`, `Dialog`, `Collapsible`, `ToolTip`,
  `BulkActions`, `Dropzone` y `BlogEditor`.
- Select sin formulario: `Select/components/SelectControl`.
- Se conserva la colección SVG proporcionada en `Icons/icons.tsx`.

Cada componente principal usa carpeta PascalCase, `index.ts` con reexportación
por defecto, archivo `.tsx` y CSS Module con el mismo nombre. La lógica propia
está en hooks locales. Los hooks globales proporcionados por el usuario se
mantienen; no se añadieron hooks globales nuevos.

```tsx
import { Form } from 'informed';
import Input from './components/Input';
import DatePicker from './components/DatePicker';

export default function Example() {
    return (
        <Form>
            <Input
                identifier="fullName"
                label="Nombre"
                required
            />
            <DatePicker
                field="birthDate"
                label="Nacimiento"
            />
            <DatePicker
                field="occurredAt"
                label="Atención"
                mode="datetime"
            />
            <button type="submit">Guardar</button>
        </Form>
    );
}
```

DatePicker usa `YYYY-MM-DD` por defecto, sin desplazar cumpleaños por zona horaria.
Con `mode="datetime"` guarda un instante ISO en UTC y lo muestra en hora local.
InputFile lee archivos localmente; Dropzone selecciona, previsualiza y reordena.
**Ninguno sube archivos automáticamente.** Cloudinary y su contrato de backend
siguen pendientes; no se introdujo Firebase para resolver imports antiguos.

El alias `@/src/...` está configurado tanto en Vite como en TypeScript.
Los tipos propios viven en archivos `.ts`, no en declaraciones `.d.ts` que
puedan ocultar errores con `skipLibCheck`. `erasableSyntaxOnly` está desactivado
porque los tipos públicos de EditorJS incluyen enums en archivos `.ts`;
esto no desactiva la comprobación de tipos del proyecto.

Las utilidades de validación copiadas son auxiliares heredados: no sustituyen
las reglas, permisos ni validaciones del backend. No se migró su lógica a una
política clínica. La recuperación usa el contrato específico de autenticación;
no existe creación pública de cuentas.

## Inicio conectado (modo API)

`/dashboard/inicio` consulta `GET /api/v1/dashboard`. Requiere reiniciar el backend
con el código actualizado; no requiere migración, seed ni cambios de credenciales.

- Solo el nutriólogo autenticado con perfil puede leer su resumen; ADMIN no
  hereda acceso clínico. Caché TanStack Query separada por cuenta.
- Totales de pacientes activos/archivados, consultas guardadas (también de
  archivados), activos sin primera consulta y citas futuras programadas/confirmadas.
  Las citas nunca cuentan como consultas. No hay límite temporal para los totales.
- Actividad reciente: cinco últimas consultas por **fecha de registro**, no por
  fecha clínica; enlaza al detalle persistido. Se indican ambas fechas y los
  nombres actuales del directorio. No es un registro de auditoría de todas las acciones.
- Próximas cinco citas ordenadas por inicio; incluye archivados para no ocultar
  compromisos. Cada lista declara cuántos elementos muestra y su total.
- Un único snapshot transaccional RepeatableRead en MySQL, fecha de actualización
  del servidor, horarios en la zona del navegador y botón de actualización manual.
  Lectura nueva al regresar al inicio. No es un resumen en tiempo real.
- Carga temática nutricional, vacíos explícitos, rechazo de respuestas incompletas
  y error con reintento. Un fallo de actualización oculta los indicadores previos;
  jamás los reemplaza por ceros ni datos demo.
- Verificados build/lint de ambos proyectos, 307 pruebas frontend, 148 unitarias
  backend, 32 HTTP y 59 integraciones MySQL aisladas. Las integraciones nuevas
  comprueban permisos, aislamiento, orden, totales y separación de citas/consultas.

## Contraseñas conectadas (modo API)

- Desde login, «¿Olvidaste tu contraseña?» abre `/recuperar-contrasena`.
  La respuesta no revela si existe la cuenta. El enlace de un solo uso vence en
  15 minutos; `/restablecer-contrasena` exige capturar y confirmar la nueva clave.
- «Cambiar contraseña» en la navegación abre `/seguridad` y exige la actual.
  Ambas operaciones cierran todas las sesiones de esa cuenta, sin alterar datos
  clínicos. Nueva clave de 12–128 caracteres; nunca se recorta ni persiste localmente.
- No hay envío/cambio automático al abrir enlaces ni reintentos de escrituras.
  Ante resultado incierto se orienta a iniciar sesión o pedir otro enlace.
- Correo de desarrollo disponible exclusivamente en http://localhost:8025
  (Mailpit), sin enviar correos reales. Configuración y migración en el backend,
  `AUTH.md`. Producción requiere configurar un proveedor SMTP real.
- Verificación: formularios, contratos HTTP, MySQL aislado y navegador real con
  una cuenta ficticia nueva, desactivada al terminar. Cuentas existentes intactas.
  En modo demo la función no simula correo ni cambios de credenciales.

## Estilos: Tailwind CSS + CSS Modules

Tailwind CSS 4 está integrado mediante `@tailwindcss/vite`. El CSS global
`src/index.css` importa Tailwind una sola vez. Para los componentes, usar
archivos `*.module.css` y referenciar ese CSS global para habilitar `@apply`:

```css
@reference "../../index.css";

.button {
    @apply rounded-lg px-4 py-2 font-medium;
}
```

```tsx
import styles from './Button.module.css';

export default function Button() {
    return <button className={styles.button}>Guardar</button>;
}
```

Ajustar la ruta de `@reference` según la ubicación del módulo. No importar
`tailwindcss` dentro de cada módulo: `@reference` comparte las definiciones
sin duplicar el CSS global. Ejemplo funcionando: `src/App.module.css`.

### Paginación, confirmaciones y fechas

- `src/components/Pagination/` unifica directorios, historial, menús y selectores
  de pacientes. Incluye rango/total, páginas numeradas acotadas, extremos,
  puntos suspensivos y vista compacta móvil. Bloquea cambios mientras carga;
  los filtros y solicitudes siguen en los hooks locales de cada pantalla.
- `src/components/Dialog/confirmDiscard.ts` usa SweetAlert2 para salir sin guardar
  de menús y citas. Cancelar recibe el foco inicial; Escape conserva la captura.
  El diálogo padre no procesa los clics ni las teclas de la confirmación superior.
  No escribe ni reintenta operaciones. Desmontar el editor aborta su confirmación.
  El aviso `beforeunload` al cerrar/recargar la pestaña sigue siendo nativo por
  restricción del navegador; los demás diálogos propios se conservan.
- `src/utils/dateTime.ts` presenta zonas legibles y fechas locales en español,
  sin convertirlas a la zona del navegador ni alterar datos persistidos. Ejemplo:
  `Ciudad de México` y `5 de noviembre de 2026, 10:15 h`. La evaluación y el PDF
  conservan los identificadores IANA y los valores originales en sus datos fuente.

## Verificación

```sh
npm run build
npm run lint
npm test
TZ=America/Mexico_City npm test
```

Vitest + Testing Library ejercitan campos reales con Informed, validación,
archivos, Select por ratón/teclado/reset/fallback, fechas, Toggle asíncrono,
diálogo y colapsable. Importan también los componentes auxiliares y sus CSS
para detectar problemas que el starter sin usar esos componentes no descubriría.
También cubren navegación de demostración, menú, búsqueda, ordenamiento,
filtros, paginación y estados del directorio, además de los iconos del login.
No equivalen a pruebas de integración con la API ni a una validación visual completa.

Auditoría durante la adaptación: sin vulnerabilidades de producción reportadas;
persisten 10 avisos moderados de desarrollo. No se aplicó `npm audit fix --force`.

## Plantilla original

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
    globalIgnores(['dist']),
    {
        files: ['**/*.{ts,tsx}'],
        extends: [
            // Other configs...

            // Remove tseslint.configs.recommended and replace with this
            tseslint.configs.recommendedTypeChecked,
            // Alternatively, use this for stricter rules
            tseslint.configs.strictTypeChecked,
            // Optionally, add this for stylistic rules
            tseslint.configs.stylisticTypeChecked

            // Other configs...
        ],
        languageOptions: {
            parserOptions: {
                project: ['./tsconfig.node.json', './tsconfig.app.json'],
                tsconfigRootDir: import.meta.dirname
            }
            // other options...
        }
    }
]);
```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x';
import reactDom from 'eslint-plugin-react-dom';

export default defineConfig([
    globalIgnores(['dist']),
    {
        files: ['**/*.{ts,tsx}'],
        extends: [
            // Other configs...
            // Enable lint rules for React
            reactX.configs['recommended-typescript'],
            // Enable lint rules for React DOM
            reactDom.configs.recommended
        ],
        languageOptions: {
            parserOptions: {
                project: ['./tsconfig.node.json', './tsconfig.app.json'],
                tsconfigRootDir: import.meta.dirname
            }
            // other options...
        }
    }
]);
```
