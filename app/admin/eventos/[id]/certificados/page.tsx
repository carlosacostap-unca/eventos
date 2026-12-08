import { requireEventAccess } from "@/lib/auth/event-access";
import Link from "next/link";
import { notFound } from "next/navigation";

import { generateCertificatesAction, regenerateCertificatesAction } from "@/app/actions/certificates";
import { uploadTemplateAction } from "@/app/actions/events";
import { CertificateTextForm } from "@/components/certificate-text-form";
import { EventAdminNav } from "@/components/event-admin-nav";
import { SubmitButton } from "@/components/submit-button";
import { offersAttendanceCertificate } from "@/lib/domain/event-details";
import { getEventById } from "@/lib/services/events";
import { listCertificateRows } from "@/lib/services/certificates";
import { listRegistrations } from "@/lib/services/registrations";
import { listModalities, modalityVersion } from "@/lib/services/modalities";
import { eventExhibitions } from "@/lib/services/modal-registration";
import { exhibitionTitle } from "@/lib/domain/modalities";

export default async function CertificatesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    created?: string;
    reused?: string;
    regenerated?: string;
    eligible?: string;
    ok?: string;
    error?: string;
  }>;
}) {
  const { id } = await params;
  await requireEventAccess(id);
  const notice = await searchParams;
  const event = await getEventById(id);
  if (!event) notFound();
  const modes = await listModalities(id);
  const enabled = modes.length ? modes.some((m) => m.entrega) : offersAttendanceCertificate(event);

  const [rows, registrations, groups] = await Promise.all([
    listCertificateRows(id),
    listRegistrations(id),
    modes.length ? eventExhibitions(id) : Promise.resolve({ exhibitions: [], members: [] }),
  ]);
  const accredited = registrations.filter((item) => item.acreditado).length;
  const titles = new Map(await Promise.all(groups.exhibitions.map(async (group) => [group.id, exhibitionTitle((await modalityVersion(group.version)).esquema, group.respuestas)] as const)));
  const pending = registrations.flatMap((person) => {
    if (person.tipo_alta === "vinculada" || (person.modalidad ? !modes.some((mode) => mode.id === person.modalidad && mode.entrega) : !enabled)) return [];
    const owned = groups.exhibitions.filter((group) => group.responsable === person.id);
    return owned.length ? owned.filter((group) => !rows.some((row) => row.certificate.exposicion === group.id)).map((group) => ({ person, key: group.id, title: titles.get(group.id) })) : rows.some((row) => row.registration.id === person.id && !row.certificate.exposicion) ? [] : [{ person, key: person.id, title: undefined }];
  });

  return (
    <main className="admin-main">
      <Link className="back-link" href={"/admin/eventos/" + id}>
        ← Volver al evento
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Cierre del evento</p>
          <h1>Certificados</h1>
          <p>{event.titulo}</p>
        </div>
        {enabled && !modes.length && (
          <a
          className="button button-secondary"
          href={"/api/admin/eventos/" + id + "/certificados/preview"}
          target="_blank"
          rel="noreferrer"
        >
          Vista previa PDF
          </a>
        )}
      </div>
      <EventAdminNav event={event} />

      {enabled && <p>Los certificados pendientes se emiten cada 15 minutos desde el inicio del evento hasta una hora después de su finalización. También podés generar un lote manualmente.</p>}
      {!enabled && (
        <div className="notice notice-error" role="status">
          Este evento no entrega certificados de asistencia. Podés cambiarlo en la{" "}
          <Link className="text-link" href={"/admin/eventos/" + id + "/editar"}>configuración</Link>.
        </div>
      )}
      {notice.eligible ? (
        <div className="notice notice-success" role="status">
          Lote procesado: {notice.created || 0} certificados nuevos,{" "}
          {notice.regenerated || 0} reemplazados y {notice.reused || 0} reutilizados
          para {notice.eligible} inscripciones o exposiciones elegibles.
        </div>
      ) : null}
      {notice.ok === "plantilla" ? (
        <div className="notice notice-success" role="status">
          La plantilla se guardó correctamente.
        </div>
      ) : null}
      {notice.error ? (
        <div className="notice notice-error" role="alert">
          {notice.error === "deshabilitado"
            ? "Este evento no entrega certificados de asistencia."
            : "No se pudo guardar la plantilla. Usá un PDF, PNG o JPG válido de hasta 10 MB."}
        </div>
      ) : null}

      {enabled && modes.length > 0 && <section className="panel form-stack"><h2>Certificados por modalidad</h2><p>El certificado individual requiere la acreditación del titular. El certificado compartido requiere la del responsable de la exposición. Revocar esa acreditación elimina el certificado.</p><Link className="text-link" href={`/admin/eventos/${id}/modalidades`}>Configurar plantillas, textos y reglas por modalidad</Link><div className="actions-row">{modes.filter((m) => m.entrega).map((m) => <a className="button button-secondary" key={m.id} href={`/api/admin/eventos/${id}/certificados/preview?modalidad=${m.id}`} target="_blank" rel="noreferrer">Vista previa: {m.nombre}</a>)}</div><div className="actions-row"><form action={generateCertificatesAction.bind(null, id)}><SubmitButton pendingLabel="Generando…">Generar certificados</SubmitButton></form><form action={regenerateCertificatesAction.bind(null, id)}><SubmitButton className="button button-secondary" pendingLabel="Regenerando…">Regenerar certificados</SubmitButton></form></div><p className="muted">Generar reutiliza los archivos existentes. Regenerar reemplaza los PDFs con la configuración y los integrantes actuales.</p></section>}
      {enabled && !modes.length && (
        <>
          <section className="certificate-setup">
            <article className="panel">
              <div className="section-heading compact">
                <div>
                  <p className="eyebrow">Diseño</p>
                  <h2>Plantilla del certificado</h2>
                </div>
                <span className="badge">
                  {event.plantilla_certificado ? "Personalizada" : "Predeterminada"}
                </span>
              </div>
              <p className="muted">
                Podés usar la plantilla institucional incluida o cargar un fondo PDF,
                PNG o JPG. La vista previa nunca crea certificados.
              </p>
              <form
                className="upload-form"
                action={uploadTemplateAction.bind(null, id)}
              >
                <label className="file-field">
                  <span>Archivo de plantilla</span>
                  <input
                    type="file"
                    name="plantilla"
                    accept="application/pdf,image/png,image/jpeg"
                    required
                  />
                </label>
                <button className="button button-secondary" type="submit">
                  Guardar plantilla
                </button>
              </form>
            </article>

            <article className="panel action-panel">
              <p className="eyebrow">Emisión</p>
              <h2>Generar lote</h2>
              <p>
                Hay <strong>{accredited}</strong> personas acreditadas. Revocar una acreditación elimina el certificado de esa persona.
              </p>
              <form action={generateCertificatesAction.bind(null, id)}>
                <SubmitButton pendingLabel="Generando certificados…">
                  Generar certificados
                </SubmitButton>
              </form>
              <small>Repetir el lote reutiliza certificados existentes.</small>
              <form action={regenerateCertificatesAction.bind(null, id)}>
                <SubmitButton className="button button-secondary" pendingLabel="Regenerando certificados…">
                  Regenerar certificados
                </SubmitButton>
              </form>
              <small>
                Reemplaza los PDFs de las personas acreditadas y genera los que
                falten. Primero guardá los cambios en los textos o la plantilla:
                se usará la última versión guardada.
              </small>
            </article>
          </section>
          <CertificateTextForm event={event} />
        </>
      )}

      {pending.length > 0 && <section className="panel"><h2>Pendientes de emisión</h2><ul>{pending.map(({ person, key, title }) => <li key={key}><strong>{person.apellidos}, {person.nombres}</strong> · {title ?? modes.find((mode) => mode.id === person.modalidad)?.nombre ?? "Asistente"} · {person.acreditado ? "Listo para generar" : "Pendiente de acreditación de la persona principal"}</li>)}</ul></section>}
      <section className="panel">
        <div className="section-heading compact">
          <div>
            <p className="eyebrow">Documentos emitidos</p>
            <h2>Certificados generados</h2>
          </div>
          <div className="inline-stats">
            <span>{rows.length} generados</span>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Participante</th>
                <th>Generado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ registration, certificate, stale, eligible, members, exhibitionTitle }) => (
                <tr key={certificate.id}>
                  <td>
                    <strong>
                      {registration.apellidos}, {registration.nombres}
                    </strong>
                    <small>{registration.email}</small>
                    {exhibitionTitle && <small><strong>{exhibitionTitle}</strong></small>}
                    {members?.map((member) => <small key={member}>{member}</small>)}
                    <small>{certificate.alcance === "grupo" ? "PDF compartido de exposición" : "Certificado individual"}{stale ? " · Pendiente de regeneración" : eligible === false ? " · No habilitado" : ""}</small>
                  </td>
                  <td>{new Intl.DateTimeFormat("es-AR", {
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(new Date(certificate.generado_en))}</td>
                  <td>
                    <div className="row-actions">
                      {!stale && eligible !== false && <a
                        className="text-link"
                        href={"/api/admin/certificados/" + certificate.id}
                      >
                        Descargar
                      </a>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 ? (
            <div className="empty-inline">
              Todavía no se generaron certificados para este evento.
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
