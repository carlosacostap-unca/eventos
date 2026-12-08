"use server";

import { revalidatePath } from "next/cache";

import type { ActionState } from "@/app/actions/state";
import { requireEventAccess } from "@/lib/auth/event-access";
import { DomainError } from "@/lib/domain/errors";
import { registrationInputSchema } from "@/lib/domain/models";
import { FormValidationError } from "@/lib/domain/modalities";
import { getEventBySlug } from "@/lib/services/events";
import {
  createWalkIn,
  registerPublic,
  setAttendance,
  updateRegistration,
} from "@/lib/services/registrations";

function registrationFromForm(formData: FormData) {
  return {
    nombres: formData.get("nombres"),
    apellidos: formData.get("apellidos"),
    email: formData.get("email"),
    documento: formData.get("documento"),
  };
}

export async function updateRegistrationAction(
  eventId: string,
  registrationId: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireEventAccess(eventId);
  const parsed = registrationInputSchema.safeParse(registrationFromForm(formData));
  if (!parsed.success) return { fields: parsed.error.flatten().fieldErrors };
  try {
    await updateRegistration(eventId, registrationId, { ...parsed.data, ...(formData.has("respuestas") ? { respuestas: JSON.parse(String(formData.get("respuestas"))) } : {}) }, admin.adminId);
  } catch (error) {
    if (error instanceof FormValidationError) return { fields: error.fields, message: error.message };
    if (error instanceof DomainError) return { message: error.message };
    return { message: "No se pudieron guardar los cambios. Intentá nuevamente." };
  }
  revalidatePath("/admin/eventos/" + eventId);
  revalidatePath("/admin/eventos/" + eventId + "/acreditacion");
  revalidatePath("/admin/eventos/" + eventId + "/acreditacion/listado");
  revalidatePath("/admin/eventos/" + eventId + "/reportes");
  revalidatePath("/admin/eventos/" + eventId + "/certificados");
  revalidatePath("/admin/eventos/" + eventId + "/inscritos");
  return { ok: true, message: "Los datos fueron actualizados." };
}

export async function registerAction(
  slug: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = registrationInputSchema.safeParse(registrationFromForm(formData));
  if (!parsed.success) return { fields: parsed.error.flatten().fieldErrors };

  const event = await getEventBySlug(slug);
  if (!event) return { message: "El evento no existe." };

  try {
    const editToken = String(formData.get("editToken") ?? "");
    await registerPublic(event, parsed.data, editToken || undefined);
    for (const suffix of ["", "/inscritos", "/acreditacion", "/acreditacion/listado", "/exposiciones", "/certificados", "/reportes"]) revalidatePath("/admin/eventos/" + event.id + suffix);
    revalidatePath("/" + slug);
    return {
      ok: true,
      message: editToken ? "Tu inscripción y tus datos fueron actualizados." : "Tu inscripción quedó confirmada. Te esperamos en el evento.",
    };
  } catch (error) {
    if (error instanceof DomainError) return { message: error.message };
    return { message: "No pudimos registrar la inscripción. Intentá nuevamente." };
  }
}

export async function toggleAttendanceAction(formData: FormData) {
  const registrationId = String(formData.get("registrationId") || "");
  const eventId = String(formData.get("eventId") || "");
  const accredited = formData.get("accredited") === "true";
  if (!registrationId || !eventId) return;
  const admin = await requireEventAccess(eventId, "accredit");
  await setAttendance(registrationId, accredited, admin.adminId, eventId);
  revalidatePath("/admin/eventos/" + eventId);
  revalidatePath("/admin/eventos/" + eventId + "/acreditacion");
  revalidatePath("/admin/eventos/" + eventId + "/acreditacion/listado");
  revalidatePath("/admin/eventos/" + eventId + "/reportes");
  revalidatePath("/admin/eventos/" + eventId + "/certificados");
  revalidatePath("/admin/eventos/" + eventId + "/inscritos");
}

export async function createWalkInAction(
  eventId: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireEventAccess(eventId, "accredit");
  const parsed = registrationInputSchema.safeParse(registrationFromForm(formData));
  if (!parsed.success) return { fields: parsed.error.flatten().fieldErrors };

  try {
    await createWalkIn(
      eventId,
      parsed.data,
      admin.adminId,
      admin.eventRole === "administrador_evento" && formData.get("confirmarExcepcion") === "on",
      admin.eventRole === "acreditador",
    );
    revalidatePath("/admin/eventos/" + eventId);
    revalidatePath("/admin/eventos/" + eventId + "/acreditacion");
    revalidatePath("/admin/eventos/" + eventId + "/acreditacion/listado");
    revalidatePath("/admin/eventos/" + eventId + "/inscritos");
    revalidatePath("/admin/eventos/" + eventId + "/certificados");
    revalidatePath("/admin/eventos/" + eventId + "/reportes");
    return { ok: true, message: "La persona fue agregada y acreditada." };
  } catch (error) {
    if (error instanceof DomainError) return { message: error.message };
    return { message: "No se pudo registrar a la persona." };
  }
}
