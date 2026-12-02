/** Versiones de términos y política de privacidad (T8). */
export type LegalAudience = "consumer" | "business";
export type LegalDocumentType = "terms" | "privacy";
export type LegalStatus = "draft" | "published" | "retired";

export interface LegalDocument {
  id: string;
  audience: LegalAudience;
  documentType: LegalDocumentType;
  version: string;
  title: string;
  body: string;
  contentSha256: string;
  publishedAt: string | null;
  status: LegalStatus;
  createdBy: string | null;
  publishedBy: string | null;
  createdAt: string;
  updatedAt: string;
  acceptances: number;
}

export const AUDIENCE_LABELS: Record<LegalAudience, string> = {
  consumer: "Clientes (app)",
  business: "Comercios (panel)",
};

export const DOCUMENT_TYPE_LABELS: Record<LegalDocumentType, string> = {
  terms: "Términos y condiciones",
  privacy: "Política de privacidad",
};

export const LEGAL_STATUS_LABELS: Record<LegalStatus, string> = {
  draft: "Borrador",
  published: "Vigente",
  retired: "Retirada",
};

/** Mismo formato que valida el backend: "1", "2026.1", "v2-beta"… */
export function isValidVersion(version: string) {
  return /^[0-9A-Za-z][0-9A-Za-z._-]{0,39}$/.test(version.trim());
}

/** Agrupa por público y tipo, con la versión vigente aparte. */
export function groupLegalDocuments(documents: LegalDocument[]) {
  const groups: Array<{
    audience: LegalAudience;
    documentType: LegalDocumentType;
    current: LegalDocument | null;
    versions: LegalDocument[];
  }> = [];
  for (const audience of ["consumer", "business"] as const) {
    for (const documentType of ["terms", "privacy"] as const) {
      const versions = documents
        .filter((d) => d.audience === audience && d.documentType === documentType)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      groups.push({
        audience,
        documentType,
        current: versions.find((d) => d.status === "published") ?? null,
        versions,
      });
    }
  }
  return groups;
}

/** Aviso antes de publicar: quienes aceptaron la anterior deberán aceptar de nuevo. */
export function publishWarning(
  draft: Pick<LegalDocument, "version" | "audience" | "documentType">,
  current: Pick<LegalDocument, "version" | "acceptances"> | null,
) {
  const what = `${DOCUMENT_TYPE_LABELS[draft.documentType]} para ${AUDIENCE_LABELS[draft.audience].toLowerCase()}`;
  if (!current) return `Vas a publicar la versión ${draft.version} de ${what}. Una vez publicada no se puede editar ni borrar.`;
  return `Vas a publicar la versión ${draft.version} de ${what} y retirar la ${current.version}. ${current.acceptances} aceptaciones de la versión anterior quedarán pendientes de aceptar de nuevo. Una vez publicada no se puede editar ni borrar.`;
}
