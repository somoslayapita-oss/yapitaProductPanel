import type { User } from "firebase/auth";
import { Plus, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import {
  AUDIENCE_LABELS,
  DOCUMENT_TYPE_LABELS,
  LEGAL_STATUS_LABELS,
  groupLegalDocuments,
  isValidVersion,
  publishWarning,
  type LegalAudience,
  type LegalDocument,
  type LegalDocumentType,
} from "../legalDocuments";

type Draft = {
  id?: string;
  audience: LegalAudience;
  documentType: LegalDocumentType;
  version: string;
  title: string;
  body: string;
};

const when = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("es-BO", { timeZone: "America/La_Paz" })
    : "—";

/**
 * Versiones de términos y privacidad. Un borrador se edita; al publicarlo se
 * retira la versión vigente y ya no cambia. El texto lo provee el equipo.
 */
export default function LegalDocumentsView({ user }: { user: User }) {
  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [viewing, setViewing] = useState<LegalDocument | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setDocuments(await api<LegalDocument[]>(user, "/admin/legal-documents"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo cargar.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function publish(document: LegalDocument, current: LegalDocument | null) {
    if (!window.confirm(publishWarning(document, current))) return;
    setError(null);
    try {
      await api(user, `/admin/legal-documents/${document.id}/publish`, { method: "POST" });
      setNotice(`Versión ${document.version} publicada.`);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo publicar.");
    }
  }

  const groups = groupLegalDocuments(documents);

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">LEGAL</p>
          <h1>Términos y privacidad</h1>
          <p className="muted">
            Los clientes aceptan al registrarse y el dueño acepta por su comercio. Cada
            aceptación guarda la versión exacta.
          </p>
        </div>
        <button
          className="primary-button"
          onClick={() =>
            setEditing({ audience: "consumer", documentType: "terms", version: "", title: "", body: "" })
          }
        >
          <Plus size={18} />
          Nueva versión
        </button>
      </header>
      {notice && <div className="alert success">{notice}</div>}
      {error && <div className="alert error">{error}</div>}
      {loading && <p className="muted">Cargando…</p>}
      <div className="legal-groups">
        {groups.map((group) => (
          <section key={`${group.audience}-${group.documentType}`} className="business-panel legal-group">
            <div className="toolbar">
              <div>
                <strong>{DOCUMENT_TYPE_LABELS[group.documentType]}</strong>
                <small className="muted"> · {AUDIENCE_LABELS[group.audience]}</small>
              </div>
              <small className={group.current ? "muted" : "legal-missing"}>
                {group.current ? `Vigente: v${group.current.version}` : "Sin versión publicada"}
              </small>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Versión</th>
                    <th>Estado</th>
                    <th>Aceptaciones</th>
                    <th>Publicada</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {group.versions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="empty-cell">
                        Todavía no hay versiones.
                      </td>
                    </tr>
                  )}
                  {group.versions.map((document) => (
                    <tr key={document.id}>
                      <td>
                        <strong className="table-main">v{document.version}</strong>
                        <small>{document.title}</small>
                      </td>
                      <td>
                        <span className={`legal-status ${document.status}`}>
                          {LEGAL_STATUS_LABELS[document.status]}
                        </span>
                      </td>
                      <td>{document.acceptances}</td>
                      <td>
                        {when(document.publishedAt)}
                        {document.publishedBy && <small>{document.publishedBy}</small>}
                      </td>
                      <td className="row-actions">
                        {document.status === "draft" ? (
                          <>
                            <button className="text-button" onClick={() => setEditing({ ...document })}>
                              Editar
                            </button>
                            <button
                              className="text-button"
                              onClick={() => void publish(document, group.current)}
                            >
                              Publicar
                            </button>
                          </>
                        ) : (
                          <button className="text-button" onClick={() => setViewing(document)}>
                            Ver texto
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
      {editing && (
        <DraftModal
          user={user}
          draft={editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            setNotice(message);
            void load();
          }}
        />
      )}
      {viewing && (
        <div className="modal-backdrop" onClick={() => setViewing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">
                  {DOCUMENT_TYPE_LABELS[viewing.documentType]} · v{viewing.version}
                </p>
                <h2>{viewing.title}</h2>
                <small className="muted">SHA-256 {viewing.contentSha256}</small>
              </div>
              <button className="icon-button" onClick={() => setViewing(null)} title="Cerrar">
                <X size={18} />
              </button>
            </div>
            <div className="form-section legal-body">{viewing.body}</div>
          </div>
        </div>
      )}
    </>
  );
}

function DraftModal({
  user,
  draft,
  onClose,
  onSaved,
}: {
  user: User;
  draft: Draft;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [form, setForm] = useState(draft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = !draft.id;

  async function save() {
    if (saving) return;
    if (isNew && !isValidVersion(form.version)) {
      setError("La versión usa letras, números, puntos, guiones o guion bajo (p. ej. 2026.1).");
      return;
    }
    if (!form.title.trim() || !form.body.trim()) {
      setError("Completa el título y el texto.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (isNew) {
        await api(user, "/admin/legal-documents", {
          method: "POST",
          body: JSON.stringify({ ...form, version: form.version.trim(), title: form.title.trim() }),
        });
      } else {
        await api(user, `/admin/legal-documents/${draft.id}`, {
          method: "PATCH",
          body: JSON.stringify({ title: form.title.trim(), body: form.body }),
        });
      }
      onSaved(isNew ? `Borrador v${form.version.trim()} creado.` : "Borrador guardado.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-header">
          <div>
            <p className="eyebrow">{isNew ? "NUEVO BORRADOR" : "EDITAR BORRADOR"}</p>
            <h2>{isNew ? "Nueva versión legal" : `v${draft.version}`}</h2>
            <p className="muted">Un borrador no lo ve nadie hasta que lo publiques.</p>
          </div>
          <button className="icon-button" onClick={onClose} title="Cerrar">
            <X size={18} />
          </button>
        </div>
        <div className="form-section">
          {error && <div className="alert error">{error}</div>}
          <div className="form-grid">
            <label>
              Público
              <select
                disabled={!isNew}
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value as LegalAudience })}
              >
                {Object.entries(AUDIENCE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Documento
              <select
                disabled={!isNew}
                value={form.documentType}
                onChange={(e) => setForm({ ...form, documentType: e.target.value as LegalDocumentType })}
              >
                {Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Versión
              <input
                disabled={!isNew}
                maxLength={40}
                value={form.version}
                onChange={(e) => setForm({ ...form, version: e.target.value })}
                placeholder="2026.1"
              />
            </label>
            <label>
              Título
              <input
                maxLength={160}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Términos y condiciones de Yapita"
              />
            </label>
            <label className="full-field">
              Texto
              <textarea
                rows={16}
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                placeholder="Pega aquí el texto aprobado."
              />
            </label>
          </div>
          <p className="field-help">
            Los términos de clientes deben mencionar el uso del carnet de identidad antes de
            habilitar la acumulación con CI.
          </p>
        </div>
        <div className="modal-footer">
          <button className="secondary-button" onClick={onClose}>
            Cancelar
          </button>
          <button className="primary-button" disabled={saving} onClick={() => void save()}>
            {saving ? "Guardando…" : "Guardar borrador"}
          </button>
        </div>
      </div>
    </div>
  );
}
