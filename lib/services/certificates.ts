import "server-only";

import { type RecordModel } from "pocketbase";

import { createCertificatePdf } from "@/lib/certificates/pdf";
import { DomainError } from "@/lib/domain/errors";
import type { ParticipantAccess } from "@/lib/certificates/public-access";
import { offersAttendanceCertificate } from "@/lib/domain/event-details";
import type {
  CertificateRecord,
  RegistrationRecord,
} from "@/lib/domain/models";
import { createServicePocketBase } from "@/lib/pocketbase/client";
import { audit } from "@/lib/services/audit";
import { getEventById } from "@/lib/services/events";
import { batchCertificateDesign, fetchProtectedFile, loadEventTypeName, loadTemplate, eligibleCertificateIssues, queueCertificate } from "./certificate-issuance";
import { listRegistrations } from "@/lib/services/registrations";
import { listModalities, modalityVersion } from "./modalities";
import { certificateSubject, canDownloadModalCertificate } from "./certificate-subjects";
import { exhibitionTitle } from "@/lib/domain/modalities";
import { withOperationLock } from "./operation-lock";

function toCertificate(record: RecordModel): CertificateRecord {
  return record as unknown as CertificateRecord;
}

export async function previewCertificate(eventId: string, modalityId?: string) {
  const event = await getEventById(eventId);
  if (!event) throw new DomainError("NOT_FOUND", "El evento no existe.");
  if (modalityId) {
    const modes = await listModalities(eventId);
    const mode = modes.find((m) => m.id === modalityId);
    if (!mode) throw new DomainError("NOT_FOUND", "La modalidad no pertenece al evento.");
    const definition = (await modalityVersion(mode.version_publicada)).esquema;
    const members = definition.certificate === "grupo" ? [{ nombres: "Nombre del alumno", apellidos: "Apellido", documento: "12345678", role: definition.principal, roleId: "principal" }, ...definition.roles.flatMap((r) => Array.from({ length: r.min }, () => ({ nombres: "Nombre de ejemplo", apellidos: "Apellido del integrante", documento: "23456789", role: r.label, roleId: r.id })))] : undefined;
    return createCertificatePdf({ event: { ...event, textos_certificado: mode.textos_certificado }, eventTypeName: await loadEventTypeName(event), registration: { id: "vista-previa", nombres: members?.[0].nombres ?? "Nombre", apellidos: members?.[0].apellidos ?? "Apellido", documento: "12345678", respuestas: Object.fromEntries(definition.fields.map(field => [field.id, field.label + " de ejemplo"])) }, members, template: mode.plantilla_certificado ? await fetchProtectedFile(mode as unknown as RecordModel, mode.plantilla_certificado) : undefined });
  }
  if (!offersAttendanceCertificate(event)) {
    throw new DomainError("DISABLED", "Este evento no entrega certificados.");
  }
  return createCertificatePdf({
    event,
    eventTypeName: await loadEventTypeName(event),
    registration: {
      id: "vista-previa",
      nombres: "Nombre",
      apellidos: "Apellido",
      documento: "00.000.000",
    },
    template: await loadTemplate(event),
  });
}

export async function generateCertificates(
  eventId: string,
  adminId: string,
  options: { regenerate?: boolean } = {},
) {
  const pb = await createServicePocketBase();
  return withOperationLock(pb, "evento:" + eventId, async (assertOwned) => {
    const event = await getEventById(eventId);
    if (!event) throw new DomainError("NOT_FOUND", "El evento no existe.");
    const configured = (await listModalities(eventId)).length > 0;
    if (!configured && !offersAttendanceCertificate(event)) throw new DomainError("DISABLED", "Este evento no entrega certificados.");
    const design = batchCertificateDesign(pb, event);
    const totals = { created: 0, reused: 0, regenerated: 0, eligible: 0 };
    for (const registration of await listRegistrations(eventId)) {
      for (const issue of await eligibleCertificateIssues(pb, event, registration, configured)) {
        const batch = pb.createBatch();
        const result = await queueCertificate(pb, batch, event, issue.registration, design, issue.modal, options.regenerate);
        if (result !== "reused") {
          if (issue.modal) {
            const current = await pb.collection("inscripciones").getOne<RegistrationRecord>(registration.id);
            const subject = await certificateSubject(pb, event, current, issue.modal.exhibition?.id);
            if (!subject?.eligible || subject.hash !== issue.modal.hash) throw new DomainError("INVALID", "Los datos cambiaron durante la emisión. Volvé a generar el lote.");
          }
          await assertOwned();
          await batch.send();
        }
        totals[result]++;
        totals.eligible++;
      }
    }
    await audit({ adminId, action: options.regenerate ? "certificados.regenerados" : "certificados.generados", entity: "evento", entityId: eventId, data: totals });
    return totals;
  });
}

export type CertificateRow = {
  registration: RegistrationRecord;
  certificate: CertificateRecord;
  stale?: boolean;
  eligible?: boolean;
  members?: string[];
  exhibitionTitle?: string;
};

export async function listCertificateRows(eventId: string): Promise<CertificateRow[]> {
  const pb = await createServicePocketBase();
  const records = await pb.collection("certificados").getFullList({
    filter: pb.filter("evento = {:eventId}", { eventId }),
    sort: "generado_en",
    expand: "inscripcion",
  });

  const rows = records.flatMap((record) => {
    const expanded = record.expand as { inscripcion?: RecordModel } | undefined;
    if (!expanded?.inscripcion) return [];
    return [
      {
        registration: expanded.inscripcion as unknown as RegistrationRecord,
        certificate: toCertificate(record),
      },
    ];
  });
  return Promise.all(rows.map(async (row) => {
    if (!row.certificate.modalidad) return row;
    const event = await getEventById(eventId);
    const subject = event ? await certificateSubject(pb, event, row.registration, row.certificate.exposicion || undefined) : null;
    const title = subject?.exhibition ? exhibitionTitle((await modalityVersion(subject.exhibition.version)).esquema, subject.exhibition.respuestas) : undefined;
    return { ...row, exhibitionTitle: title, stale: !!row.certificate.huella && row.certificate.huella !== subject?.hash, eligible: !!subject?.eligible, members: subject?.members.map((m) => `${m.role}: ${m.person.apellidos}, ${m.person.nombres}`) };
  }));
}

export async function getCertificateDownload(certificateId: string, access?: ParticipantAccess) {
  const pb = await createServicePocketBase();
  const certificate = toCertificate(
    await pb.collection("certificados").getOne(certificateId),
  );
  const registration = (await pb
    .collection("inscripciones")
    .getOne(certificate.inscripcion)) as unknown as RegistrationRecord;
  if (certificate.modalidad) {
    let ids = access?.registrationIds ?? [registration.id];
    // Cookies históricas contienen IDs de certificados; se conservan solo para su titular.
    if (access?.certificateIds.includes(certificateId) && !ids.length) ids = [registration.id];
    if (!await canDownloadModalCertificate(pb, certificate, ids)) throw new DomainError("UNAUTHORIZED", "El certificado no está disponible.");
    const file = await fetchProtectedFile(certificate as unknown as RecordModel, certificate.archivo);
    return { bytes: file.bytes, filename: "certificado-" + (certificate.exposicion || registration.documento_normalizado) + ".pdf" };
  }
  if (access && (!registration.acreditado || registration.evento !== certificate.evento ||
      (!access.certificateIds.includes(certificateId) && !access.registrationIds.includes(registration.id)))) {
    throw new DomainError("UNAUTHORIZED", "El certificado no está disponible.");
  }
  const file = await fetchProtectedFile(
    certificate as unknown as RecordModel,
    certificate.archivo,
  );
  return {
    bytes: file.bytes,
    filename: "certificado-" + registration.documento_normalizado + ".pdf",
  };
}
