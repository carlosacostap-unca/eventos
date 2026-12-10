"use client";

import { useActionState, useState } from "react";
import { uploadMaterialAction, deleteMaterialAction } from "@/app/actions/materials";
import { initialActionState } from "@/app/actions/state";
import { FormMessage } from "@/components/form-feedback";
import { SubmitButton } from "@/components/submit-button";
import { MATERIAL_ACCEPT, materialFileError } from "@/lib/domain/materials";

export function MaterialUploadForm({ eventId }: { eventId: string }) {
  const [state, action, pending] = useActionState(uploadMaterialAction.bind(null, eventId), initialActionState);
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState("archivo");
  const isLink = kind === "enlace";
  return <form action={action} className="panel form-stack">
    <h2>Adjuntar material</h2>
    <label className="field"><span>Tipo de material</span>
      <select name="tipo" value={kind} onChange={(event) => { setKind(event.target.value); setError(null); }}>
        <option value="archivo">Archivo</option>
        <option value="enlace">Enlace</option>
      </select>
    </label>
    <FormMessage message={error || state.message} success={!error && state.ok} />
    <label className="field"><span>Título (opcional)</span><input name="titulo" maxLength={160} placeholder="Por ejemplo: Diapositivas de la charla" /></label>
    {isLink ? <label className="field"><span>URL del enlace</span>
      <input name="url" type="url" placeholder="https://…" required />
    </label> : <label className="file-field"><span>Archivo</span>
      <input name="archivo" type="file" accept={MATERIAL_ACCEPT} required
        onChange={(event) => setError(event.target.files?.[0] ? materialFileError(event.target.files[0]) : null)} />
      <small>Imágenes, PDF, PowerPoint y documentos de Office/OpenDocument. Máximo 25 MB por archivo.</small>
    </label>}
    <button type="submit" className="button button-primary" disabled={pending || !!error} aria-busy={pending}>{pending ? "Guardando…" : isLink ? "Adjuntar enlace" : "Subir material"}</button>
  </form>;
}

export function MaterialDeleteForm({ eventId, materialId }: { eventId: string; materialId: string }) {
  const [state, action] = useActionState(deleteMaterialAction.bind(null, eventId, materialId), initialActionState);
  return <form action={action} onSubmit={(event) => { if (!window.confirm("¿Eliminar este material? Dejará de estar disponible para los asistentes.")) event.preventDefault(); }}>
    <SubmitButton className="button button-secondary" pendingLabel="Eliminando…">Eliminar</SubmitButton>
    <FormMessage message={state.message} />
  </form>;
}
