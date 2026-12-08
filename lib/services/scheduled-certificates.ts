import "server-only";
import type PocketBase from "pocketbase";
import type { CertificateRecord, EventRecord, RegistrationRecord } from "@/lib/domain/models";
import type { Exhibition } from "@/lib/domain/modalities";
import { offersAttendanceCertificate } from "@/lib/domain/event-details";
import { certificateSubject } from "./certificate-subjects";
import { batchCertificateDesign, eligibleCertificateIssues, findIssuedCertificate, queueCertificate } from "./certificate-issuance";
import { listModalities } from "./modalities";
import { withOperationLock } from "./operation-lock";

const interval = 15 * 60_000;
const hour = 60 * 60_000;

// Si el reloj cruza el límite entre dos consultas, recoge el último turno debido.
export function certificateBatchSlot(event: Pick<EventRecord, "inicio" | "fin">, now: number, previousPoll = now) {
  const start = Date.parse(event.inicio);
  const end = Date.parse(event.fin) + hour;
  if (!Number.isFinite(start) || !Number.isFinite(end) || now < start) return null;
  const slot = now >= end ? end : start + Math.floor((now - start) / interval) * interval;
  return now > end && slot <= previousPoll ? null : slot;
}

export async function issueScheduledCertificates(pb: PocketBase, event: EventRecord, slot: number) {
  const modes = await listModalities(event.id);
  if (modes.length ? !modes.some((mode) => mode.entrega) : !offersAttendanceCertificate(event)) return;
  const registrations = await pb.collection("inscripciones").getFullList<RegistrationRecord>({
    filter: pb.filter('evento = {:event} && acreditado = true && tipo_alta != "vinculada"', { event: event.id }),
  });
  if (!registrations.length) return;
  const filter = pb.filter("evento = {:event}", { event: event.id });
  const [issued, exhibitions] = await Promise.all([
    pb.collection("certificados").getFullList<CertificateRecord>({ filter, fields: "inscripcion,exposicion,version_formulario,modalidad" }),
    modes.length ? pb.collection("exposiciones").getFullList<Exhibition>({ filter, fields: "id,responsable" }) : [],
  ]);
  const issuedGroups = new Set(issued.map((certificate) => certificate.exposicion));
  const pendingGroups = new Set(exhibitions.filter((group) => !issuedGroups.has(group.id)).map((group) => group.responsable));
  const covered = new Set(issued.map((c) => [c.inscripcion, c.modalidad, c.version_formulario].join("/")));
  const design = batchCertificateDesign(pb, event);
  let created = 0;
  for (const registration of registrations) {
    if (registration.acreditado_en && Date.parse(registration.acreditado_en) > slot) continue;
    const key = [registration.id, registration.modalidad, registration.version_formulario].join("/");
    if (covered.has(key) && !pendingGroups.has(registration.id)) continue;
    try {
      for (const issue of await eligibleCertificateIssues(pb, event, registration, modes.length > 0)) {
        const batch = pb.createBatch();
        const result = await queueCertificate(pb, batch, event, issue.registration, design, issue.modal);
        if (result === "reused") continue;
        // Preparar el PDF puede demorar. Sólo la comprobación final y la escritura
        // comparten el bloqueo con la mesa de acreditación y la emisión manual.
        const saved = await withOperationLock(pb, "evento:" + event.id, async (assertOwned) => {
          const current = await pb.collection("inscripciones").getOne<RegistrationRecord>(registration.id);
          if (!current.acreditado || current.evento !== event.id || current.modalidad !== registration.modalidad ||
              current.acreditado_en !== registration.acreditado_en) return false;
          const freshEvent = await pb.collection("eventos").getOne<EventRecord>(event.id);
          if (freshEvent.estado === "borrador" || certificateBatchSlot(freshEvent, slot) !== slot) return false;
          if (issue.modal) {
            const subject = await certificateSubject(pb, freshEvent, current, issue.modal.exhibition?.id);
            if (!subject?.eligible || subject.hash !== issue.modal.hash || subject.exhibition?.id !== issue.modal.exhibition?.id) return false;
          } else if (!offersAttendanceCertificate(freshEvent) || current.nombres !== registration.nombres ||
                     current.apellidos !== registration.apellidos || current.documento !== registration.documento) return false;
          if (await findIssuedCertificate(pb, current.id, issue.modal ? issue.modal.exhibition?.id ?? "" : undefined)) return false;
          await assertOwned();
          await batch.send();
          return true;
        });
        if (saved) created++;
      }
    } catch {
      console.error("No se pudo emitir el certificado pendiente de la inscripción", registration.id, "en el evento", event.id);
    }
  }
  if (created) await pb.collection("auditoria").create({
    accion: "certificados.generados", entidad: "evento", entidad_id: event.id,
    datos: { origen: "programado", turno: new Date(slot).toISOString(), created },
  });
}

export async function runCertificateSchedule(pb: PocketBase, lastSlots: Map<string, number>, now: number, previousPoll: number) {
  const events = await pb.collection("eventos").getFullList<EventRecord>({
    filter: pb.filter('estado != "borrador" && inicio <= {:now} && fin >= {:earliest}', {
      now: new Date(now), earliest: new Date(previousPoll - hour),
    }),
  });
  const activeIds = new Set(events.map((event) => event.id));
  for (const id of lastSlots.keys()) if (!activeIds.has(id)) lastSlots.delete(id);
  for (const event of events) {
    const slot = certificateBatchSlot(event, now, previousPoll);
    if (slot === null || slot === lastSlots.get(event.id)) continue;
    try {
      await issueScheduledCertificates(pb, event, slot);
      lastSlots.set(event.id, slot);
    } catch {
      console.error("No se pudo procesar el lote programado del evento", event.id);
    }
  }
}
