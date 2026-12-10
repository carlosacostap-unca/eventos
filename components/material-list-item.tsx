import type { ReactNode } from "react";
import { materialSize, type Material } from "@/lib/domain/materials";

export function MaterialListItem({ material, href, children }: {
  material: Material;
  href: string;
  children?: ReactNode;
}) {
  const fileName = material.nombre_original;
  return <li>
    <div>
      <strong>{material.titulo}</strong>
      <p className="muted">{fileName ? `${fileName} · ${materialSize(material.tamano)}` : "Enlace externo"}</p>
    </div>
    <div className="row-actions">
      {fileName
        ? <a className="button button-secondary" href={href}>Descargar material</a>
        : <a className="button button-secondary" href={href} target="_blank" rel="noreferrer">Abrir enlace</a>}
      {children}
    </div>
  </li>;
}
