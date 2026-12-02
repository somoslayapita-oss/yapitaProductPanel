import type { User } from "firebase/auth";
import { ChevronDown, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import {
  CLAIM_CATEGORY_LABELS,
  CLAIM_STATUS_LABELS,
  canSubmitReply,
  claimCounts,
  claimSubjectText,
  messageStatusText,
  nextStatuses,
  type Claim,
  type ClaimStatus,
} from "../claims";

const when = (value: string) =>
  new Date(value).toLocaleString("es-BO", {
    timeZone: "America/La_Paz",
    dateStyle: "short",
    timeStyle: "short",
  });

/** Reclamos de todos los comercios: el equipo cambia el estado y responde. */
export default function ClaimsView({ user }: { user: User }) {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"all" | ClaimStatus>("open");
  const [business, setBusiness] = useState("all");
  const [selected, setSelected] = useState<Claim | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setClaims(await api<Claim[]>(user, "/admin/claims"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo cargar.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const businesses = useMemo(
    () =>
      [...new Map(claims.map((c) => [c.business.id, c.business.displayName]))].sort(
        (a, b) => a[1].localeCompare(b[1]),
      ),
    [claims],
  );
  const counts = claimCounts(claims);
  const filtered = claims.filter(
    (claim) =>
      (status === "all" || claim.status === status) &&
      (business === "all" || claim.business.id === business),
  );

  async function open(claim: Claim) {
    setError(null);
    try {
      setSelected(await api<Claim>(user, `/admin/claims/${claim.id}`));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo abrir.");
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">SOPORTE</p>
          <h1>Reclamos</h1>
          <p className="muted">
            Reclamos de clientes contra los comercios. Cambia el estado y responde;
            el cliente recibe un aviso.
          </p>
        </div>
      </header>
      {error && <div className="alert error">{error}</div>}
      <section className="metrics four">
        {(["open", "in_review", "resolved", "rejected"] as const).map((key) => (
          <article key={key} className="metric-button" onClick={() => setStatus(key)}>
            <div>
              <strong>{counts[key]}</strong>
              <span>{CLAIM_STATUS_LABELS[key]}</span>
            </div>
          </article>
        ))}
      </section>
      <section className="business-panel">
        <div className="toolbar">
          <div className="select-wrap">
            <select value={business} onChange={(e) => setBusiness(e.target.value)}>
              <option value="all">Todos los comercios</option>
              {businesses.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </div>
          <div className="select-wrap">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "all" | ClaimStatus)}
            >
              <option value="all">Todos los estados</option>
              {Object.entries(CLAIM_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Reclamo</th>
                <th>Comercio</th>
                <th>Cliente</th>
                <th>Motivo</th>
                <th>Estado</th>
                <th>Actualizado</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    Cargando reclamos…
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    No hay reclamos que coincidan.
                  </td>
                </tr>
              )}
              {filtered.map((claim) => (
                <tr key={claim.id} className="clickable-row" onClick={() => void open(claim)}>
                  <td>
                    <strong className="table-main">{claim.publicCode}</strong>
                    <small>{CLAIM_CATEGORY_LABELS[claim.category] ?? claim.category}</small>
                  </td>
                  <td>{claim.business.displayName}</td>
                  <td>
                    <strong className="table-main">{claim.customer?.fullName ?? "—"}</strong>
                    <small>{claim.customer?.publicCode}</small>
                  </td>
                  <td>
                    {claimSubjectText(claim)}
                    <small>{claim.messageCount} mensajes</small>
                  </td>
                  <td>
                    <span className={`claim-status ${claim.status}`}>
                      {CLAIM_STATUS_LABELS[claim.status]}
                    </span>
                  </td>
                  <td>{when(claim.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {selected && (
        <ClaimDetail
          user={user}
          claim={selected}
          onClose={() => setSelected(null)}
          onSaved={(claim) => {
            setSelected(claim);
            void load();
          }}
        />
      )}
    </>
  );
}

function ClaimDetail({
  user,
  claim,
  onClose,
  onSaved,
}: {
  user: User;
  claim: Claim;
  onClose: () => void;
  onSaved: (claim: Claim) => void;
}) {
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<ClaimStatus>(claim.status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStatus(claim.status);
    setBody("");
  }, [claim]);

  async function submit() {
    if (!canSubmitReply(body, status, claim.status) || saving) return;
    setSaving(true);
    setError(null);
    try {
      onSaved(
        await api<Claim>(user, `/admin/claims/${claim.id}/messages`, {
          method: "POST",
          body: JSON.stringify({
            body: body.trim() || undefined,
            status: status !== claim.status ? status : undefined,
          }),
        }),
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">RECLAMO {claim.publicCode}</p>
            <h2>{claim.business.displayName}</h2>
            <p className="muted">
              {claim.customer?.fullName} ({claim.customer?.publicCode}) ·{" "}
              {CLAIM_CATEGORY_LABELS[claim.category] ?? claim.category} ·{" "}
              {claimSubjectText(claim)}
              {claim.location ? ` · ${claim.location.name}` : ""}
            </p>
          </div>
          <button className="icon-button" onClick={onClose} title="Cerrar">
            <X size={18} />
          </button>
        </div>
        <div className="form-section">
          <p className="claim-description">{claim.description}</p>
          {claim.photoUrl && (
            <a href={claim.photoUrl} target="_blank" rel="noreferrer">
              <img className="claim-photo" src={claim.photoUrl} alt="Foto del ticket" />
            </a>
          )}
          <small className="muted">Creado el {when(claim.createdAt)}</small>
        </div>
        <div className="form-section claim-history">
          <h3>Historial</h3>
          {(claim.messages ?? []).length === 0 && <p className="muted">Sin respuestas todavía.</p>}
          {(claim.messages ?? []).map((message) => (
            <div key={message.id} className={`claim-message ${message.authorType}`}>
              <div className="claim-message-head">
                <strong>{message.author}</strong>
                <small>{when(message.createdAt)}</small>
              </div>
              {message.body && <p>{message.body}</p>}
              {messageStatusText(message) && <small>{messageStatusText(message)}</small>}
            </div>
          ))}
        </div>
        <div className="form-section">
          <h3>Responder</h3>
          {error && <div className="alert error">{error}</div>}
          <textarea
            rows={4}
            maxLength={2000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Respuesta para el cliente y el comercio (opcional si solo cambias el estado)"
          />
          <label className="field-help">
            Estado
            <select value={status} onChange={(e) => setStatus(e.target.value as ClaimStatus)}>
              <option value={claim.status}>{CLAIM_STATUS_LABELS[claim.status]} (actual)</option>
              {nextStatuses(claim.status).map((value) => (
                <option key={value} value={value}>
                  {CLAIM_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="modal-footer">
          <button className="secondary-button" onClick={onClose}>
            Cerrar
          </button>
          <button
            className="primary-button"
            disabled={saving || !canSubmitReply(body, status, claim.status)}
            onClick={() => void submit()}
          >
            {saving ? "Guardando…" : "Enviar"}
          </button>
        </div>
      </div>
    </div>
  );
}
