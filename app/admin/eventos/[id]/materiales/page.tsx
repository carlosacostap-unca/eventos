import { requireEventAccess } from "@/lib/auth/event-access";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventAdminNav } from "@/components/event-admin-nav";
import { MaterialUploadForm, MaterialDeleteForm } from "@/components/material-forms";
import { MaterialListItem } from "@/components/material-list-item";
import { getEventById } from "@/lib/services/events";
import { listMaterials } from "@/lib/services/materials";

export default async function MaterialsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventAccess(id);
  const event = await getEventById(id);
  if (!event) notFound();
  const materials = await listMaterials(id);
  return <main className="admin-main">
    <Link className="back-link" href={`/admin/eventos/${id}`}>← Volver al evento</Link>
    <div className="page-heading"><div><p className="eyebrow">Recursos para asistentes</p><h1>Materiales</h1><p>{event.titulo}</p></div></div>
    <EventAdminNav event={event} />
    <div className="materials-admin-layout">
    <MaterialUploadForm eventId={id} />
    <section className="panel">
      <h2>Materiales adjuntos</h2>
      <p className="muted">Los asistentes acreditados pueden acceder a estos materiales desde Mis certificados.</p>
      {materials.length ? <ul className="material-list">{materials.map((material) =>
        <MaterialListItem key={material.id} material={material} href={`/api/admin/materiales/${material.id}`}>
          <MaterialDeleteForm eventId={id} materialId={material.id} />
        </MaterialListItem>)}</ul> : <p className="empty-inline">Todavía no se adjuntaron materiales.</p>}
    </section>
    </div>
  </main>;
}
