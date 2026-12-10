# Eventos UNCA

Aplicación de gestión integral de eventos construida con Next.js 16 y PocketBase. Permite publicar eventos con su tipo, costo y opción de certificado, cargar disertantes con fotos, recibir inscripciones, acreditar asistentes, registrar altas presenciales, emitir certificados PDF, ofrecer su descarga segura y consultar estadísticas.

Toda la lógica de negocio y el acceso a PocketBase viven en el servidor de Next.js. El navegador usa páginas y Server Actions de Next.js y nunca recibe credenciales de servicio ni usa el SDK de PocketBase.

La agenda de inicio muestra a visitantes anónimos únicamente eventos publicados próximos o en curso. Los eventos se retiran al alcanzar su fecha y hora de finalización, incluso si siguen marcados como publicados. El personal autenticado conserva la agenda anterior y el panel administrativo mantiene su historial. El cierre de inscripción o el cupo completo no ocultan un evento que todavía no terminó.

## Documentación navegable

La [vista de ingeniería de procesos](docs/ingenieria-procesos/index.html) permite comprender el sistema mediante ocho diagramas BPMN, reglas, responsables y trazabilidad al código y las especificaciones. En la aplicación, iniciar sesión como administrador general y abrir **Procesos BPMN** desde el panel, o acceder a `/admin/documentacion/procesos`. La documentación y sus archivos verifican el permiso administrativo en cada solicitud. También se puede abrir el HTML localmente conservando su carpeta completa. Ver [alcance y mantenimiento](docs/ingenieria-procesos/README.md).

La [vista de arquitectura técnica](docs/arquitectura/README.md) documenta los componentes y sus relaciones.

## Requisitos

- Node.js 22
- npm
- Una instancia reciente de PocketBase accesible desde el servidor de Next.js

## Configuración local

1. Instalá dependencias:

    npm install

2. Copiá .env.example como .env.local y completá sus valores.
3. Generá SESSION_SECRET aleatorio y de al menos 32 caracteres.
4. Para PocketBase solo se requieren POCKETBASE_URL, POCKETBASE_ADMIN_EMAIL y POCKETBASE_ADMIN_PASSWORD.

El aprovisionador usa esas credenciales de superusuario para crear el esquema. También crea automáticamente una cuenta técnica derivada y limitada por las reglas de las colecciones; las operaciones normales de la aplicación usan esa cuenta limitada.

## Aprovisionamiento de PocketBase

Para modalidades y formularios configurables, consultar [la guía de configuración y migración](docs/modalidades-y-certificados.md). Se requiere PocketBase con batches transaccionales habilitados (al menos 100 solicitudes por batch). En una base existente, `npm run schema:modalities` permite revisar el plan y `npm run schema:modalities -- --apply` realiza la migración aditiva sin modificar credenciales; `npm run schema:modalities-check -- --probe` verifica rollback antes de habilitar las altas configuradas.

Para recibir presentaciones finales en PDF o PowerPoint por trabajo, consultar [la guía de entregas y migración](docs/presentaciones-finales.md). En una base existente, revisar `npm run schema:presentations` y aplicar los campos opcionales con `npm run schema:presentations -- --apply` antes del despliegue.

Los cierres de inscripción y de entrega de presentaciones se configuran por separado desde Modalidades y formularios, con horario de Argentina e incluyendo el último minuto indicado. En bases existentes, `npm run schema:modality-deadlines -- --apply` agrega las dos fechas opcionales sin modificar registros. Desplegar la versión que valida esos plazos para que el cierre automático se aplique también a formularios abiertos anteriormente.

El comando siguiente importa las colecciones, campos, reglas e índices y sincroniza la cuenta técnica y el administrador del panel con el email y la contraseña indicados:

    npm run schema:apply

Para actualizar solamente el esquema de una instancia ya configurada, sin cambiar las contraseñas de las cuentas, y migrar las vinculaciones existentes de disertantes, ejecutá:

    npm run schema:import

Se puede ejecutar nuevamente después de un despliegue: usa identificadores estables, actualiza el esquema y no elimina datos ajenos al manifiesto. Para comprobar una instalación nueva, ejecutalo dos veces y confirmá que la segunda corrida indique 0 vinculaciones de disertantes migradas.

Colecciones creadas:

- administradores
- cuentas_servicio
- tipos_evento
- eventos
- disertantes
- participaciones_disertantes
- inscripciones
- auditoria
- certificados
- envios_certificados
- limites_consulta_certificados

`envios_certificados` se conserva únicamente como historial de instalaciones anteriores. La aplicación no crea ni procesa nuevos envíos. Los índices impiden repetir el slug de un evento, el documento de una persona dentro del mismo evento, el número de cupo público, la participación de un disertante en un mismo evento y el certificado asociado. Un índice global por documento acelera el portal de certificados.

## Desarrollo y verificación

### Varios trabajos por alumno expositor

La consulta por DNI permite a un expositor editar uno de sus trabajos o elegir **Inscribir otro trabajo como expositor**. Cada exposición conserva sus respuestas, integrantes y certificado, con una sola identidad, acreditación y reserva por alumno responsable. Los asistentes mantienen su inscripción habitual. Un segundo expositor también puede presentar un trabajo propio, sujeto al cupo si es su primera inscripción como responsable.

Antes del despliegue en una base existente, revisar `npm run schema:multiple-exhibitions` y aplicar `npm run schema:multiple-exhibitions -- --apply` con autorización. La migración ajusta únicamente índices de exposiciones y certificados; no modifica registros, archivos ni credenciales. Ver [modalidades y certificados](docs/modalidades-y-certificados.md).

### Eventos sin límite de cupo

En **Evento → Configuración → Cupo público**, marcar **Sin límite de cupo** para recibir inscripciones sin cierre por cantidad de participantes. Al desmarcarlo se puede indicar nuevamente una cantidad. Se conserva el último límite numérico y no se eliminan inscripciones al volver a un cupo inferior al total ya registrado; en ese caso las nuevas altas públicas quedan cerradas hasta ampliar el cupo o quitar el límite.

El cierre manual y la finalización del evento siguen vigentes. Las altas presenciales de un evento sin límite no requieren confirmación de exceso. Listado, resumen y reportes muestran **Sin límite de cupo**. Los eventos anteriores conservan sus límites actuales.

Antes de desplegar en una base existente, respaldar PocketBase y ejecutar `npm run schema:unlimited-capacity -- --apply`. Sin `--apply` solo informa el estado. La migración agrega el booleano opcional `eventos.cupo_ilimitado` y elimina el máximo global de `inscripciones.numero_cupo_publico`, conservando el índice único, su validación de entero no negativo y todos los registros. Los límites por evento continúan aplicándose cuando la opción está desmarcada.

### Configurar la página pública de inscripción

En **Evento → Configuración → Página pública de inscripción** se puede mostrar u ocultar tipo de evento, descripción, fecha y hora, duración, lugar, participación gratuita/arancelada, información de certificados y disertantes. Cada evento conserva sus propias opciones. Los datos siguen disponibles para la gestión y los certificados; el título, el estado de inscripción y el formulario permanecen visibles cuando corresponde.

Los eventos anteriores mantienen toda la información visible hasta que se guarden otras preferencias. Antes del despliegue en una base existente, ejecutar `npm run schema:public-page -- --apply` con las credenciales existentes, después de respaldar PocketBase. Sin `--apply` solo informa el estado. La migración agrega únicamente el campo JSON opcional `eventos.pagina_publica`, es reejecutable y no actualiza registros, inscripciones ni certificados.

La página de las XII Jornadas Estudiantiles de Investigación e Innovación Tecnológica incluye **Ver programa completo**: horarios, títulos y expositores de los 31 trabajos, acreditaciones, apertura, pausa, preguntas y cierre. El programa se puede consultar sin inscripción y descargar en PDF, incluso con la inscripción cerrada. La transcripción oficial está en `lib/content/event-programs.ts`, vinculada al ID del evento, y el PDF original en `public/programas/`. Se publican con el despliegue de la aplicación; no requieren migrar PocketBase.

### Comandos locales

    npm run dev
    npm run lint
    npm run typecheck
    npm test
    npm run build

El acceso administrativo está en `/iniciar-sesion`. El portal público de certificados está en `/mis-certificados`.

## Flujo operativo

1. Iniciá sesión con una cuenta de la colección administradores. También se acepta el superusuario de PocketBase configurado en el despliegue.
2. En Tipos de eventos, creá las categorías necesarias; podés editarlas y desactivarlas sin cambiar los eventos existentes.
3. Creá un evento, asignale un tipo, indicá si es gratuito y si se entregará certificado, y dejalo como borrador o con la inscripción deshabilitada.
4. En la pestaña Disertantes agregá personas nuevas o reutilizá perfiles ya cargados en otros eventos, incluidos sus datos y foto. Las fotos nuevas admiten JPG, PNG o WebP de hasta 5 MB. Quitar un disertante de un evento solo elimina su participación; editar su perfil actualiza todos los eventos donde participa. Revisá la página pública en /identificador-publico y, cuando corresponda, publicá el evento y habilitá la inscripción. Los enlaces antiguos /eventos/identificador-publico redirigen a la URL corta.
5. Durante el evento, usá Acreditación para marcar asistentes o crear altas presenciales. Estas altas se acreditan de inmediato y pueden superar el cupo público.
6. En Certificados, validá la vista previa. La aplicación emite los pendientes cada 15 minutos desde el inicio del evento hasta una hora después del cierre. También podés generar un lote manual. Cada asistente podrá descargar sus PDF desde `/mis-certificados` usando el mismo DNI de la inscripción.
7. En Reportes, filtrá participantes y exportá CSV.

## Portal público de certificados

### Materiales de las charlas

Cada evento tiene una pestaña **Materiales** para adjuntar archivos o enlaces web HTTP/HTTPS con título opcional. En **Enlace**, pegá la URL y elegí **Adjuntar enlace**. Los asistentes acreditados pueden abrirla desde **Mis certificados**. Si omitís el título, se muestra el dominio del sitio. Los archivos admitidos son imágenes, PDF, PowerPoint y documentos Office/OpenDocument de hasta 25 MB. La colección `materiales_evento` guarda los enlaces y conserva los archivos en el storage protegido de PocketBase.

Antes de desplegar esta funcionalidad, ejecutar `npm run schema:materials`. Este comando crea o actualiza únicamente la colección de materiales, sin eliminar otras colecciones ni cambiar cuentas o credenciales. El aprovisionamiento completo también incluye esta colección. El proxy del despliegue debe admitir solicitudes multipart de al menos 27 MB.

Al consultar su DNI en `/mis-certificados`, una persona acreditada ve los materiales de sus eventos aunque aún no se haya emitido un certificado, incluso cuando el evento no entrega certificados. La autorización firmada dura diez minutos y guarda los IDs de sus inscripciones acreditadas. Cada descarga comprueba nuevamente la acreditación y la pertenencia al evento. Revocar la asistencia impide nuevas descargas. Los tokens del storage nunca se entregan al navegador; el servidor transmite el archivo como adjunto, sin caché. Las autorizaciones anteriores basadas en certificados siguen funcionando durante su vigencia.

La consulta exige una coincidencia exacta con el DNI normalizado de una inscripción acreditada, sin solicitar email. Una consulta válida crea una autorización firmada, HttpOnly y válida por diez minutos, limitada a las inscripciones acreditadas encontradas. La descarga vuelve a validar esa autorización y la asistencia, y responde con `Cache-Control: private, no-store`.

El límite inicial es de cinco intentos por combinación de origen y DNI en una ventana de quince minutos. PocketBase guarda solamente una clave HMAC derivada con `SESSION_SECRET`; no guarda el DNI ni la IP en claro. La colección de límites y las inscripciones no tienen reglas públicas: todas las consultas pasan por Next.js con la cuenta técnica.

## Despliegue en Dokploy

Creá una aplicación desde este repositorio y elegí Nixpacks. El proyecto declara Node 22 en package.json.

- Comando de build: npm run build
- Comando de inicio: npm run start
- Puerto: 3000
- Health check sugerido: /
- Réplicas iniciales: 1

Cargá en Dokploy las variables de `.env.example`. PocketBase debe ser alcanzable desde el contenedor. El comando de inicio ejecuta el programador y Next.js en procesos independientes. La acreditación guarda la presencia y el programador emite el PDF en el siguiente turno. Al cancelar la acreditación se eliminan los certificados del titular o responsable. Fuera del horario programado sigue disponible la generación manual.

Después de desplegar:

1. Mantené los eventos como borrador o con inscripción deshabilitada.
2. Ejecutá npm run schema:apply en un trabajo temporal con las credenciales de superusuario.
3. Iniciá sesión y creá un evento de prueba.
4. Registrá una persona, acreditala y agregá un alta presencial.
5. Generá la vista previa y un certificado.
6. Abrí `/mis-certificados`, consultá con el DNI de prueba y descargá el PDF.
7. Confirmá que una combinación incorrecta, un enlace sin autorización y una autorización vencida no permitan descargarlo.
8. Revisá estadísticas y el CSV.
9. Recién entonces habilitá la inscripción pública.

## Seguridad y rotación de secretos

- SESSION_SECRET cifra la sesión administrativa y firma la autorización temporal de certificados. Rotarlo invalida ambas.
- Al cambiar la contraseña administrativa de PocketBase, actualizala en Dokploy y ejecutá nuevamente npm run schema:apply para sincronizar la cuenta técnica y el acceso al panel.
- Usá TLS tanto para PocketBase como para la aplicación.
- No expongas variables `POCKETBASE_*`, `SESSION_SECRET` ni otros secretos con prefijo `NEXT_PUBLIC_`.
- Las descargas públicas y administrativas, las vistas previas y las exportaciones deshabilitan caché y vuelven a validar su autorización.

## Respaldo y recuperación

Respaldá con regularidad el directorio pb_data de PocketBase y cualquier volumen asociado. Antes de una migración, hacé un respaldo consistente y probá la restauración en otra instancia.

Para recuperar el servicio:

1. Restaurá PocketBase y verificá sus colecciones.
2. Configurá POCKETBASE_URL, POCKETBASE_ADMIN_EMAIL y POCKETBASE_ADMIN_PASSWORD en Next.js.
3. Ejecutá npm run schema:apply para reconciliar el esquema sin borrar registros.
4. Rotá SESSION_SECRET si el incidente pudo exponerlo.
5. Verificá una consulta y descarga desde `/mis-certificados`.

## OpenSpec

OpenSpec está instalado como dependencia de desarrollo. La configuración está en openspec/config.yaml y los skills en .agents/skills. Los cambios se documentan en español dentro de openspec/changes.



## MCP de PocketBase para Codex

El proyecto incluye un servidor MCP local por `stdio` en `mcp/pocketbase-server.ts`. Lee `POCKETBASE_URL`, `POCKETBASE_ADMIN_EMAIL` y `POCKETBASE_ADMIN_PASSWORD` desde `.env.local`; las credenciales no se copian a la configuración de Codex ni se devuelven en las respuestas de las herramientas.

La configuración de proyecto está en `.codex/config.toml`. Abrí una nueva sesión de Codex dentro de este proyecto para cargar el servidor `pocketbase_eventos`. Las consultas se ejecutan directamente y las herramientas que escriben requieren aprobación según la política configurada. La eliminación también exige el argumento `confirm=true`.

Herramientas disponibles:

- `pocketbase_health`
- `pocketbase_list_collections`
- `pocketbase_describe_collection`
- `pocketbase_list_records`
- `pocketbase_get_record`
- `pocketbase_create_record`
- `pocketbase_update_record`
- `pocketbase_delete_record`

El MCP limita el acceso a las colecciones funcionales del proyecto y excluye `cuentas_servicio` y las colecciones internas de PocketBase. Para probar el protocolo, el arranque y la conectividad:

    npm run mcp:check
