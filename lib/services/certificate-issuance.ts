import "server-only";
import type PocketBase from "pocketbase";
import { ClientResponseError, type RecordModel } from "pocketbase";
import { createCertificatePdf } from "@/lib/certificates/pdf";
import { offersAttendanceCertificate } from "@/lib/domain/event-details";
import { recordId } from "@/lib/domain/fingerprints";
import type { EventRecord, RegistrationRecord } from "@/lib/domain/models";
import { createServicePocketBase } from "@/lib/pocketbase/client";
import { getEventTypeById } from "./event-types";
import { certificateSubjects, type CertificateSubject } from "./certificate-subjects";

export async function fetchProtectedFile(
  record: RecordModel,
  filename: string,
  client?: PocketBase,
): Promise<{ bytes: Uint8Array; mimeType: string }> {
  const pb = client ?? await createServicePocketBase();
  const token = await pb.files.getToken();
  const response = await fetch(pb.files.getURL(record, filename, { token }), {
    headers: { Authorization: pb.authStore.token },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("No se pudo descargar el archivo de PocketBase.");
  return {
    bytes: new Uint8Array(await response.arrayBuffer()),
    mimeType: response.headers.get("content-type") || "application/octet-stream",
  };
}

export async function loadTemplate(event: EventRecord) {
  if (!event.plantilla_certificado) return undefined;
  return fetchProtectedFile(
    event as unknown as RecordModel,
    event.plantilla_certificado,
  );
}

export async function loadEventTypeName(event: EventRecord) {
  const type = event.tipo_evento ? await getEventTypeById(event.tipo_evento) : null;
  return type?.nombre || "Evento";
}

type Batch = ReturnType<PocketBase["createBatch"]>;

export async function findIssuedCertificate(pb: PocketBase, registrationId: string, exhibitionId?: string) {
  const filter = exhibitionId === undefined ? "inscripcion = {:id}" : "inscripcion = {:id} && exposicion = {:exhibition}";
  try {
    return await pb.collection("certificados").getFirstListItem(pb.filter(filter, { id: registrationId, exhibition: exhibitionId ?? "" }));
  } catch (error) {
    if (!(error instanceof ClientResponseError) || error.status !== 404) throw error;
    return null;
  }
}

export function batchCertificateDesign(pb: PocketBase, event: EventRecord) {
  const templates = new Map<string, Awaited<ReturnType<typeof fetchProtectedFile>>>();
  let eventTypeName: string | undefined;
  return async (source: EventRecord | CertificateSubject["mode"]) => {
    eventTypeName ??= await loadEventTypeName(event);
    const filename = source.plantilla_certificado;
    if (!filename) return { eventTypeName, template: undefined };
    const key = source.id + "/" + filename;
    let template = templates.get(key);
    if (!template) {
      template = await fetchProtectedFile(source as unknown as RecordModel, filename, pb);
      templates.set(key, template);
    }
    return { eventTypeName, template };
  };
}

export async function queueCertificate(
  pb: PocketBase, batch: Batch, event: EventRecord, registration: RegistrationRecord,
  design: ReturnType<typeof batchCertificateDesign>, modal?: CertificateSubject, regenerate = false,
) {
  const existing = await findIssuedCertificate(pb, registration.id, modal ? modal.exhibition?.id ?? "" : undefined);
  if (existing && !regenerate) return "reused";
  const id = existing?.id ?? recordId();
  const { eventTypeName, template } = await design(modal?.mode ?? event);
  const pdf = await createCertificatePdf({
    event: modal ? { ...event, textos_certificado: modal.mode.textos_certificado } : event,
    eventTypeName, registration, template, certificateId: id,
    members: modal?.exhibition?.id ? modal.members.map((m) => ({ ...m.person, role: m.role, roleId: m.functionId })) : undefined,
  });
  const data = {
    evento: event.id, inscripcion: registration.id, generado_en: new Date().toISOString(),
    archivo: new File([pdf.slice().buffer as ArrayBuffer], "certificado-" + (modal ? id : registration.documento_normalizado) + ".pdf", { type: "application/pdf" }),
    ...(modal && {
      modalidad: modal.mode.id, alcance: modal.exhibition?.id ? "grupo" : "individual",
      exposicion: modal.exhibition?.id ?? "", version_formulario: registration.version_formulario,
      huella: modal.hash,
    }),
  };
  if (existing) batch.collection("certificados").update(id, data);
  else batch.collection("certificados").create({ ...data, id });
  if (modal) {
    if (existing) {
      const previous = await pb.collection("destinatarios_certificado").getFullList({ filter: pb.filter("certificado = {:id}", { id }) });
      for (const recipient of previous) batch.collection("destinatarios_certificado").delete(recipient.id);
    }
    for (const member of modal.members) batch.collection("destinatarios_certificado").create({ certificado: id, participante: member.person.id });
  }
  return existing ? "regenerated" : "created";
}

export async function eligibleCertificateIssues(
  pb: PocketBase, event: EventRecord, registration: RegistrationRecord, configured: boolean,
): Promise<Array<{ registration: RegistrationRecord; modal?: CertificateSubject }>> {
  if (!registration.acreditado || registration.tipo_alta === "vinculada") return [];
  if (registration.modalidad) {
    const subjects = await certificateSubjects(pb, event, registration);
    return subjects.filter((subject) => subject.eligible).map((subject) => ({
      registration: subject.registration, modal: subject,
    }));
  }
  if (!offersAttendanceCertificate(event)) return [];
  return configured ? [] : [{ registration }];
}

export async function queueCertificateRemoval(pb: PocketBase, batch: Batch, registration: RegistrationRecord) {
  const certificates = await pb.collection("certificados").getFullList({
    filter: pb.filter("evento = {:event} && inscripcion = {:id}", { event: registration.evento, id: registration.id }), fields: "id",
  });
  // PocketBase elimina también el archivo y los destinatarios relacionados por cascada.
  for (const certificate of certificates) batch.collection("certificados").delete(certificate.id);
  return certificates.length;
}
