# Modalidades, formularios y certificados por evento

La configuración está en **Evento → Modalidades y formularios**. Cada evento nuevo comienza con Asistente. Se puede agregar Expositor con dirección o una modalidad personalizada y copiar una configuración desde otro evento. Copiar nunca incorpora participantes, acreditaciones o certificados emitidos; si el destino ya tiene inscripciones en modalidades coincidentes, se configura cada modalidad individualmente.

## Configurar una jornada

1. Mantener Asistente con apellido, nombre, DNI y email. Usar certificado individual condicionado a acreditación propia.
2. Agregar Expositor con dirección. La configuración inicial pide los mismos cuatro datos para el alumno, el título del trabajo obligatorio, un segundo alumno expositor opcional, un director obligatorio y un codirector opcional. El título lo completa el alumno una sola vez por exposición. El teléfono es un campo adicional disponible, no un requisito predeterminado de esta jornada.
3. Agregar y ordenar los campos particulares. Se admiten texto corto/largo, número con límites, fecha, email, teléfono, selección simple/múltiple y casilla. Las secciones agrupan campos y los grupos definen funciones, mínimos y máximos de personas.
4. Elegir para Expositor un PDF compartido condicionado a acreditación de la persona principal. Todos sus integrantes son destinatarios del mismo documento, con sus nombres, DNI y funciones.
5. Guardar la configuración y comprobar la vista previa PDF. Cada modalidad tiene su entrega, plantilla y textos. Se puede cargar un fondo PDF, PNG o JPG de hasta 10 MB o volver al fondo institucional.

Los cuatro datos de identidad siempre son obligatorios. El editor admite hasta 50 campos principales, 30 por función, cinco funciones y veinte integrantes vinculados en total. Los límites individuales y el tamaño de respuestas también se validan en servidor. Las reglas disponibles son individual por acreditación propia y grupal por acreditación del responsable; no se ejecutan reglas programadas por el administrador.

## Inscripción y operación

Una persona tiene un único registro y una modalidad por DNI normalizado dentro del evento. No puede ser asistente y expositor simultáneamente. Los directores y codirectores aparecen como expositores desde que se confirma la inscripción del alumno; pueden acreditarse sin crearles otra inscripción. Un director que acompaña a varios alumnos conserva una sola identidad y acreditación con varios vínculos de exposición.

El cupo público se aplica a personas principales: un asistente o un alumno expositor reserva un lugar. Presentar más trabajos conserva la misma reserva del expositor. Los integrantes vinculados no reservan lugares adicionales; si presentan su primer trabajo propio, pasan a responsables y reservan un lugar sujeto al cupo. Los reportes separan esas reservas del total de personas que podrían concurrir. No hay cupos separados por modalidad en esta entrega. En Configuración se puede marcar **Sin límite de cupo**; en ese caso no hay cierre ni confirmación presencial por exceso de cantidad, y se mantienen el cierre manual y la finalización del evento.

La acreditación confirma presencia individual; no cambia la modalidad ni acredita a otros integrantes. En alta presencial solo se acredita a la persona principal atendida y se mantiene la confirmación administrativa cuando se supera el cupo. Las personas vinculadas ya existentes se buscan en la lista para acreditarlas.

### Varios trabajos del mismo alumno expositor

Al consultar su DNI, un expositor puede elegir un trabajo en **Trabajo que querés editar** o pulsar **Inscribir otro trabajo como expositor**. El alta de otro trabajo usa el formulario publicado y comienza con respuestas e integrantes vacíos, conservando los datos personales. Editar recupera la versión, respuestas e integrantes de la exposición elegida. Un asistente mantiene su inscripción habitual y no recibe el alta de trabajos adicionales.

Un alumno conserva una identidad, acreditación y reserva, con tantas exposiciones como trabajos presente. Cada exposición tiene sus propios datos, dirección, segundo alumno opcional y certificado. Cambiar un título o sus integrantes afecta solo ese trabajo; corregir la identidad común puede dejar pendientes de regeneración los certificados en que aparece esa persona. Una consulta vencida por cambios concurrentes debe repetirse.

Un segundo alumno expositor puede registrar un trabajo propio mediante la misma opción. Su participación anterior se conserva; la primera inscripción como responsable está sujeta al cupo. Las siguientes exposiciones propias mantienen esa reserva. La acreditación continúa siendo individual por persona.

En administración, **Exposiciones** muestra una tarjeta por trabajo con edición independiente. Cuando una persona tiene varios trabajos, **Acreditación** permite corregir su identidad y deriva la edición de respuestas a cada exposición. Certificados, pendientes, portal por DNI y reportes distinguen cada trabajo por su título, aun cuando tengan el mismo responsable.

Antes de desplegar este cambio en una base existente, ejecutar `npm run schema:multiple-exhibitions` para revisar el plan y, con la operación autorizada, `npm run schema:multiple-exhibitions -- --apply`. La migración conserva registros y archivos: cambia el índice único de responsable por uno de búsqueda y limita la unicidad de certificado por persona a documentos individuales. Se conserva el certificado único por exposición y el DNI único por evento. Es reejecutable y no modifica credenciales.

### Segundo alumno expositor opcional

El formulario ofrece **Agregar segundo alumno expositor**. Se admite como máximo uno, con nombres, apellidos, DNI y email obligatorios al agregarlo, y un DNI distinto de los demás integrantes. Comparte la exposición, el título, la dirección y el certificado grupal; conserva su propio registro y acreditación. Su incorporación no crea otra exposición ni otra reserva principal.

Al consultar su DNI, el segundo alumno ve que ya está inscripto como **Segundo alumno expositor**, junto con el trabajo y el alumno responsable. Puede elegir **Modificar mis datos** y guardar sus correcciones, **Dejar mi inscripción como está** sin realizar cambios o inscribir otro trabajo propio. La corrección conserva la modalidad, el vínculo, el cupo y la acreditación. Si el responsable modificó o retiró su vínculo mientras editaba, debe consultar el DNI nuevamente. Los integrantes vinculados editan su propia identidad; la edición de trabajo, dirección e integrantes corresponde al responsable o a la organización.

En **Acreditación**, tanto el administrador como el acreditador ven su función y pueden buscarlo por DNI, filtrar por **Segundo alumno expositor** y acreditarlo individualmente. La acreditación del segundo alumno no acredita al responsable ni a otros integrantes. Los reportes por exposición y el certificado grupal incluyen su nombre y función.

Las versiones ya publicadas de la modalidad con código `expositor` y certificado grupal incorporan esta función opcional al leerse, dentro de los límites de cinco funciones y veinte integrantes. Si una configuración ya agotó esos límites, la organización debe liberar espacio desde Modalidades y formularios. No se modifican las versiones almacenadas ni se agregan registros hasta que alguien guarda una inscripción. Se mantienen los campos obligatorios originales; no se necesita una migración de base. Las modalidades personalizadas conservan sus funciones configuradas.

En **Acreditación** se corrigen identidad y respuestas principales; en **Exposiciones** se corrigen integrantes y respuestas de cada vínculo. Las correcciones administrativas se auditan. La persona principal también puede buscar su DNI en el formulario público y actualizar su inscripción, incluida la modalidad. Los conflictos de identidad de integrantes compartidos se resuelven con la organización.

## Certificados y recursos

| Caso | Certificado | Materiales |
| --- | --- | --- |
| Asistente acreditado | Individual, si su modalidad entrega | Por acreditación propia |
| Alumno expositor acreditado | Compartido, si su modalidad entrega | Por acreditación propia |
| Director/codirector ausente, alumno acreditado | El mismo PDF compartido | No habilitados por la presencia del alumno |
| Director/codirector presente, alumno sin acreditar | No habilita el PDF de esa exposición | Por acreditación propia |

La aplicación emite los certificados pendientes en lotes cada 15 minutos desde el inicio de cada evento hasta una hora después de su finalización. Al cumplirse esa hora se procesa un último lote aunque el intervalo sea más corto. Cada lote incluye a las personas acreditadas al horario del turno, también las de alta presencial, cuya modalidad entrega certificados. Para exposiciones se emite un PDF por trabajo del responsable. Revocar su acreditación elimina esos certificados y una nueva acreditación habilita la emisión con nuevos códigos en el siguiente lote. Desde **Certificados**, Generar completa los faltantes y reutiliza los archivos ya emitidos. Regenerar reemplaza el PDF conservando su identificador y destinatarios vigentes. Cambiar plantilla o textos no modifica automáticamente documentos emitidos.

Corregir identidad o integrantes deja desactualizados los certificados afectados: su descarga queda pendiente de regeneración. Retirar un vínculo revoca el acceso de esa persona; revocar la acreditación del alumno responsable elimina el PDF compartido. La aplicación vuelve a verificar estas condiciones en cada descarga, aunque exista una autorización anterior.

El portal conserva su consulta por DNI y autorización temporal. Un director puede ver varios certificados de exposiciones del mismo evento. Los certificados históricos y las autorizaciones anteriores mantienen compatibilidad. Los materiales siguen exigiendo presencia propia.

Cambiar campos o grupos publica una nueva versión. Las inscripciones anteriores conservan su versión; no se les exige un campo agregado posteriormente. Un formulario abierto con una versión anterior debe actualizarse antes de confirmar.

### Títulos de trabajos y plantillas con composición propia

Los textos pueden incluir respuestas principales mediante `{campo:identificador}`. El editor muestra las variables disponibles junto a sus etiquetas. Por ejemplo, un campo obligatorio `titulo_trabajo` puede aparecer en Participación como `expositor de la comunicación oral: «{campo:titulo_trabajo}»`. Las respuestas se sustituyen como texto, sin interpretar variables que contengan. Corregirlas deja pendiente de regeneración un certificado emitido con esos datos.

Una plantilla PDF puede definir campos de texto vacíos `certificado.cuerpo`, `certificado.integrantes` y `certificado.fecha` en su primera página. El primero activa la composición de párrafo y es obligatorio; el segundo es necesario para grupos; el tercero coloca Lugar y fecha. Sus rectángulos y tamaños de fuente fijan las áreas de impresión. Deben quedar dentro de la página y sin superponerse, con fuente entre 9 y 30 puntos. El cuerpo une introducción, participante, documento, participación y evento; los campos del formulario y el participante se destacan en negrita cursiva. Los integrantes vinculados se detallan por función con su DNI; la persona principal figura en el cuerpo.

Si se incorpora un segundo alumno expositor, ambos alumnos aparecen con sus DNI en el párrafo principal, antes de la participación, con concordancia en plural. La función se identifica por su código `segundo_expositor`, aunque cambie su etiqueta visible. El director y el codirector quedan en el bloque de integrantes; las funciones optativas solo se incluyen cuando existen. La vista previa predeterminada muestra únicamente las funciones obligatorias.

El generador conserva las imágenes y textos estáticos de esa plantilla, elimina los campos interactivos del PDF final y ajusta los textos dentro de sus áreas. Si no caben a nueve puntos, continúa en otras páginas del mismo documento. Las plantillas sin esos campos conservan la composición anterior. Los fondos deben estar limpios de nombres, DNI y trabajos de ejemplo: subir un certificado completo como fondo duplica sus datos al generar uno nuevo.

## Recuperación de datos por DNI al inscribirse

La inscripción pública comienza con el DNI o documento. Al salir de ese campo, presionar Enter o pulsar **Buscar datos**, se buscan coincidencias exactas del documento normalizado y se precargan nombres, apellidos y email. No se solicita confirmar el correo ni recibir un código. Si hay varias inscripciones, se usa la actual del mismo evento para mantener coherencia entre exposiciones; si no existe, se toma la más recientemente actualizada de otros eventos. Los datos quedan editables antes de confirmar. Si no existe coincidencia o falla la consulta, se muestran los campos para cargarlos manualmente.

El mismo mecanismo funciona para Asistente, alumno Expositor, director y codirector, y para eventos anteriores sin modalidades. Cambiar el DNI borra la identidad precargada e invalida consultas en curso. Los campos particulares del evento, como título del trabajo, no se copian de otra jornada. Las correcciones de una inscripción no modifican los datos de otros eventos.

Si el DNI ya está inscripto en el evento actual, se recuperan la modalidad, las respuestas y los integrantes de su exposición. La persona puede corregir sus datos y elegir otra modalidad, por ejemplo pasar de Asistente a Expositor, completar título, director y demás campos, y pulsar **Guardar cambios en mi inscripción**. El guardado actualiza el mismo registro y conserva su lugar, origen y acreditación; no acredita automáticamente a otras personas. Al mantener la modalidad se conserva también la versión del formulario original. Los integrantes compartidos mantienen su identidad y no se sobrescriben desde la inscripción de otra persona.

La consulta por DNI entrega un permiso firmado de edición limitado al documento y evento consultados durante treinta minutos. Si alguien modifica la inscripción o su exposición mientras el formulario está abierto, se pide buscar el DNI nuevamente. El cambio de modalidad, las respuestas y los vínculos de exposición se guardan en un único batch transaccional. La edición sigue disponible con el cupo completo, pero respeta el cierre manual y la finalización. Las altas nuevas mantienen el control de cupo y la unicidad del DNI. Si la persona está vinculada a otras exposiciones, el cambio de modalidad requiere resolver esos vínculos con la organización. Los certificados afectados por una corrección requieren regeneración según las reglas habituales.

Por decisión de configuración del flujo, conocer un DNI permite recuperar los datos de contacto y actualizar la inscripción de ese documento en el evento consultado sin autenticación adicional. Las búsquedas de integrantes y las coincidencias de otros eventos devuelven solo identidad. La consulta de la persona principal incluye además su inscripción actual y el permiso temporal de edición; no devuelve asistencia, archivos ni detalles de eventos anteriores. La consulta exige un evento publicado, habilitado y vigente, y admite hasta 30 búsquedas por origen en 15 minutos, compartidas entre documentos y réplicas. Se usan claves HMAC y el almacén de límites existente, sin registrar IP o DNI en texto plano. Alcanzar el límite no impide completar el formulario manualmente; para editar una inscripción existente se necesita una consulta válida. No requiere migración de esquema ni modificación de registros históricos.

La integración `tests/registration-prefill.integration.test.ts` comprueba en PocketBase local reutilización, prioridad del evento actual, correcciones, duplicados, conservación exacta de registros y bytes de un PDF histórico y persistencia del límite de consultas. Las pruebas de acciones y servicios cubren validación, campos devueltos, eventos cerrados y carga manual ante fallos. Se verificaron en navegador la inscripción completa de alumno/director/codirector, la corrección del email, una persona nueva en el formulario anterior y el descarte de una respuesta demorada tras cambiar el DNI.

## Preparación y despliegue de la base

La migración específica utiliza las credenciales existentes para autenticar y **no crea usuarios ni cambia contraseñas**. No se debe sustituir por el aprovisionador general de credenciales. Antes de aplicarla, respaldar datos y archivos de PocketBase y suspender altas durante el backfill.

```powershell
npm run schema:modalities
npm run schema:modalities -- --apply
npm run schema:modalities-check -- --probe
```

El primer comando informa cantidades sin escribir. El segundo agrega el esquema y migra eventos, inscripciones y destinatarios históricos conservando IDs, reservas, asistencia y archivos. Los checkpoints son registros y relaciones únicos: ejecutar otra vez reanuda lo pendiente sin duplicar ni regenerar PDF. Antes de abrir nuevas modalidades, comprobar los totales y una descarga histórica.

El servidor PocketBase debe admitir batches transaccionales y tenerlos habilitados para la identidad de servicio. Configurar al menos 100 solicitudes por batch y tamaño suficiente para la plantilla permitida. La comprobación `--probe` intenta una transacción con un registro válido y otro deliberadamente inválido: debe fallar y persistir cero registros. Si el servidor no admite batches, no se pueden publicar modalidades ni confirmar altas configuradas; no se usan escrituras secuenciales como reemplazo.

El modo de comprobación de la migración informa también si batches está habilitado y su límite de solicitudes. La aplicación de la migración se detiene antes de escribir si batches está deshabilitado o el límite es menor a 100.

La aplicación usa un bloqueo persistente con índice único para coordinar réplicas mientras modifica un evento o emite certificados. Un bloqueo de una operación interrumpida vence a los diez minutos y puede recuperarse; ante una operación activa el usuario puede reintentar. No hay un mutex de proceso como garantía de cupo.

En caso de regresión, cerrar nuevas altas de modalidades y mantener los lectores compatibles con los datos nuevos. No eliminar colecciones ni volver a una aplicación que interprete a todos como asistentes. Restaurar un respaldo requiere conciliar las inscripciones posteriores al respaldo.

## Verificación y trazabilidad

Las guías instaladas de Next.js consultadas fueron `01-app/02-guides/forms.md`, `01-app/01-getting-started/07-mutating-data.md`, `01-app/01-getting-started/15-route-handlers.md` y la referencia de `revalidatePath`. Se mantienen acciones asíncronas separadas del cliente, validación/autorización dentro de cada acción, parámetros de ruta asíncronos, formularios con `useActionState` y respuestas de descarga privadas sin caché.

| Especificación del cambio | Evidencia principal |
| --- | --- |
| modalidades-y-formularios-por-evento | `lib/domain/modalities.test.ts`, `app/actions/modalities.test.ts`, integración de versiones y copia, recorrido del editor con publicación de v2 |
| participantes-y-exposiciones | `tests/modalities.integration.test.ts`: grupos completos, reintento idempotente, mismo DNI concurrente, director compartido, promoción a principal y último cupo |
| certificados-por-modalidad | `lib/services/certificate-subjects.test.ts`: ocho combinaciones de presencia; integración de mismo ID/bytes, revocación y regeneración; PDFs de dos y tres integrantes renderizados |
| reportes-por-modalidad | Integración de exportaciones y filtros, `lib/domain/csv.test.ts`, recorrido de Reportes con personas, reservas, exposiciones y documentos diferenciados |
| edicion-datos-acreditacion | Pruebas existentes de acciones/servicio, integración de corrección del director y edición de vínculos con versión original |
| materiales-para-asistentes | Pruebas existentes de recursos/descarga, integración de director ausente con certificado y sin materiales, acreditación propia habilitando materiales y certificado histórico migrado |

Las pruebas de integración nuevas se ejecutan **solo** con `POCKETBASE_URL=http://127.0.0.1:8099` y `RUN_MODALITIES_INTEGRATION=1`; rechazan otra URL antes de escribir. Se usó PocketBase 0.40.1 aislado. `KEEP_MODALITIES_FIXTURE=1` permite conservar una jornada sintética para revisar el navegador; por defecto las pruebas eliminan sus eventos. Las credenciales de producción nunca se deben reutilizar en esta base.

Los artefactos visuales se guardan en `output/playwright/` y `output/pdf/`, excluidos de Git. La entrega debe comprobar `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build` y la validación estricta del cambio OpenSpec. Estas comprobaciones no implican despliegue ni aplicación de la migración en producción.

Se comprobaron en navegador publicación del formulario v2 con un campo obligatorio, rechazo de codirector incompleto y retiro del grupo opcional, confirmación de expositor con director existente, acreditación del alumno, emisión de un PDF nuevo reutilizando dos existentes, consulta del director ausente con varias exposiciones, retirada de acceso tras revocar al alumno y formulario de cuatro campos de un evento histórico migrado. Los reportes de la jornada sintética mostraron seis personas únicas, cuatro reservas principales, tres exposiciones y tres PDFs. Se revisaron visualmente certificados de dos y tres integrantes con nombres largos; los grupos más extensos continúan en páginas adicionales dentro del mismo PDF sin reducir el texto por debajo de nueve puntos.
