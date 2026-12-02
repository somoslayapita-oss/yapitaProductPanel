import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type { Business } from "../types";
import LogoPicker from "./LogoPicker";

interface Props {
  business: Business;
  saving: boolean;
  error: string | null;
  onClose(): void;
  onSave(file: File | null, remove: boolean): Promise<void>;
}
export default function BusinessLogoModal({
  business,
  saving,
  error,
  onClose,
  onSave,
}: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [remove, setRemove] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!saving && (file || remove)) await onSave(file, remove);
  }
  return (
    <div className="modal-backdrop">
      <form
        className="modal"
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label={`Logo de ${business.displayName}`}
      >
        <header className="modal-header">
          <div>
            <h2>Logo de {business.displayName}</h2>
            <p className="muted">Elige la imagen que verán los consumidores.</p>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Cerrar"
            disabled={saving}
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        {error && (
          <div role="alert" className="alert error">
            {error}
          </div>
        )}
        <section className="form-section">
          <LogoPicker
            value={file}
            currentUrl={business.logoUrl}
            removed={remove}
            disabled={saving}
            onChange={(next) => {
              setFile(next);
              setRemove(false);
            }}
            onRemove={() => {
              setFile(null);
              setRemove(true);
            }}
          />
          {remove && (
            <p className="field-help">El logo se eliminará al guardar.</p>
          )}
        </section>
        <footer className="modal-footer">
          <button
            type="button"
            className="secondary-button"
            disabled={saving}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            className="primary-button"
            disabled={saving || (!file && !remove)}
          >
            {saving ? "Guardando logo…" : "Guardar logo"}
          </button>
        </footer>
      </form>
    </div>
  );
}
