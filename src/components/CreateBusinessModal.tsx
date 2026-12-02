import { FormEvent, useState } from "react";
import { Building2, MapPin, UserRound, X } from "lucide-react";
import LogoPicker from "./LogoPicker";
import { BRAND_COLOR_OPTIONS } from "../brandColors";
import type {
  BusinessCategory,
  CreateBusinessInput,
  Department,
} from "../types";

const initial: CreateBusinessInput = {
  displayName: "",
  legalName: "",
  categoryId: "",
  description: "",
  contactEmail: "",
  contactPhone: "",
  brandColor: "#7c3aed",
  status: "active",
  ownerFullName: "",
  ownerEmail: "",
  locationName: "Sucursal principal",
  addressLine: "",
  city: "La Paz",
  departmentCode: "LP",
};

interface Props {
  categories: BusinessCategory[];
  departments: Department[];
  saving: boolean;
  error: string | null;
  created: boolean;
  onClose(): void;
  onCreate(input: CreateBusinessInput, logo: File | null): Promise<void>;
}

export default function CreateBusinessModal({
  categories,
  departments,
  saving,
  error,
  onClose,
  onCreate,
  created,
}: Props) {
  const [form, setForm] = useState(initial);
  const [logo, setLogo] = useState<File | null>(null);

  function update<K extends keyof CreateBusinessInput>(
    key: K,
    value: CreateBusinessInput[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    await onCreate(form, logo);
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <form className="modal" onSubmit={submit}>
        <header className="modal-header">
          <div>
            <p className="eyebrow">NUEVA CUENTA DE COMERCIO</p>
            <h2>Dar de alta un negocio</h2>
            <p className="muted">
              Crearemos el comercio, su primera sucursal y la invitación owner.
            </p>
          </div>
          <button
            type="button"
            className="icon-button"
            disabled={saving}
            aria-label="Cerrar"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        {error && <div className="alert error">{error}</div>}
        <div className="form-section">
          <LogoPicker value={logo} disabled={saving} onChange={setLogo} />
        </div>
        <fieldset
          disabled={saving || created}
          style={{ border: 0, padding: 0, margin: 0 }}
        >
          <div className="form-section">
            <h3>
              <Building2 size={18} /> Comercio
            </h3>
            <div className="form-grid">
              <label>
                Nombre comercial
                <input
                  required
                  value={form.displayName}
                  onChange={(e) => update("displayName", e.target.value)}
                />
              </label>
              <label>
                Razón social
                <input
                  value={form.legalName}
                  onChange={(e) => update("legalName", e.target.value)}
                />
              </label>
              <label className="full-field">
                Categoría principal
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) => update("categoryId", e.target.value)}
                >
                  <option value="" disabled>
                    Selecciona una categoría
                  </option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Email de contacto
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => update("contactEmail", e.target.value)}
                />
              </label>
              <label>
                Teléfono
                <input
                  value={form.contactPhone}
                  onChange={(e) => update("contactPhone", e.target.value)}
                />
              </label>
              <label className="full-field">
                Descripción
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                />
              </label>
              <label>
                Estado inicial
                <select
                  value={form.status}
                  onChange={(e) =>
                    update("status", e.target.value as "draft" | "active")
                  }
                >
                  <option value="active">Activo</option>
                  <option value="draft">Borrador</option>
                </select>
              </label>
              <label>
                Color de marca
                <div className="brand-color-select">
                  <span
                    aria-hidden="true"
                    className="brand-color-swatch"
                    style={{ backgroundColor: form.brandColor }}
                  />
                  <select
                    value={form.brandColor}
                    onChange={(e) => update("brandColor", e.target.value)}
                  >
                    {BRAND_COLOR_OPTIONS.map((color) => (
                      <option key={color.value} value={color.value}>
                        {color.label}
                      </option>
                    ))}
                  </select>
                </div>
              </label>
            </div>
          </div>
          <div className="form-section">
            <h3>
              <UserRound size={18} /> Propietario
            </h3>
            <div className="form-grid">
              <label>
                Nombre completo
                <input
                  required
                  value={form.ownerFullName}
                  onChange={(e) => update("ownerFullName", e.target.value)}
                />
              </label>
              <label>
                Correo de acceso
                <input
                  required
                  type="email"
                  value={form.ownerEmail}
                  onChange={(e) => update("ownerEmail", e.target.value)}
                />
              </label>
            </div>
            <p className="field-help">
              El propietario activará este correo y elegirá su contraseña con
              Firebase.
            </p>
          </div>
          <div className="form-section">
            <h3>
              <MapPin size={18} /> Sucursal principal
            </h3>
            <div className="form-grid">
              <label>
                Nombre
                <input
                  required
                  value={form.locationName}
                  onChange={(e) => update("locationName", e.target.value)}
                />
              </label>
              <label>
                Dirección
                <input
                  required
                  value={form.addressLine}
                  onChange={(e) => update("addressLine", e.target.value)}
                />
              </label>
              <label>
                Ciudad
                <input
                  value={form.city}
                  onChange={(e) => update("city", e.target.value)}
                />
              </label>
              <label>
                Departamento
                <select
                  required
                  value={form.departmentCode}
                  onChange={(e) => update("departmentCode", e.target.value)}
                >
                  {departments.map((department) => (
                    <option key={department.code} value={department.code}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </fieldset>
        <footer className="modal-footer">
          <button
            type="button"
            className="secondary-button"
            disabled={saving}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button className="primary-button" disabled={saving}>
            {saving
              ? created
                ? "Subiendo logo…"
                : "Creando comercio…"
              : created
                ? logo
                  ? "Reintentar logo"
                  : "Continuar sin logo"
                : "Crear comercio"}
          </button>
        </footer>
      </form>
    </div>
  );
}
