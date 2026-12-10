"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/app/actions/state";
import { requireEventAccess } from "@/lib/auth/event-access";
import { DomainError } from "@/lib/domain/errors";
import { uploadMaterial, deleteMaterial } from "@/lib/services/materials";

function refreshMaterials(eventId: string) {
  revalidatePath(`/admin/eventos/${eventId}/materiales`);
  revalidatePath("/mis-certificados/resultados");
}

export async function uploadMaterialAction(eventId: string, _state: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireEventAccess(eventId);
  const isLink = form.get("tipo") === "enlace";
  const source = isLink ? String(form.get("url") ?? "") : form.get("archivo");
  if (source === null || (!isLink && !(source instanceof File))) return { message: "Seleccioná un archivo." };
  try {
    await uploadMaterial(eventId, String(form.get("titulo") || ""), source, admin.adminId);
  } catch (error) {
    return { message: error instanceof DomainError ? error.message : "No se pudo guardar el material. Intentá nuevamente." };
  }
  refreshMaterials(eventId);
  return { ok: true, message: "El material está disponible para los asistentes acreditados." };
}

export async function deleteMaterialAction(eventId: string, materialId: string): Promise<ActionState> {
  const admin = await requireEventAccess(eventId);
  try {
    await deleteMaterial(eventId, materialId, admin.adminId);
  } catch (error) {
    return { message: error instanceof DomainError ? error.message : "No se pudo eliminar el material." };
  }
  refreshMaterials(eventId);
  return { ok: true };
}
