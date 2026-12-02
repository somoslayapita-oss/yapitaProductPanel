import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  type User,
} from "firebase/auth";
import {
  Building2,
  ChevronDown,
  CircleUserRound,
  FileText,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { createBusinessWithLogo } from "./businessMedia";
import { logoFormData } from "./logoUpload";
import BusinessLogoModal from "./components/BusinessLogoModal";
import ClaimsView from "./components/ClaimsView";
import CreateBusinessModal from "./components/CreateBusinessModal";
import LegalDocumentsView from "./components/LegalDocumentsView";
import Login from "./components/Login";
import { auth } from "./firebase";
import type {
  Business,
  BusinessCategory,
  CreateBusinessInput,
  Department,
} from "./types";

type SessionState = "loading" | "anonymous" | "authorized" | "forbidden";
type View = "businesses" | "claims" | "legal";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<SessionState>("loading");
  const [view, setView] = useState<View>("businesses");
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingBusinesses, setLoadingBusinesses] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdBusinessId, setCreatedBusinessId] = useState<string | null>(
    null,
  );
  const [logoBusiness, setLogoBusiness] = useState<Business | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoSaving, setLogoSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(
    null,
  );
  const [checkingVerification, setCheckingVerification] = useState(false);

  const loadBusinesses = useCallback(async (activeUser: User) => {
    setLoadingBusinesses(true);
    setError(null);
    try {
      const [nextBusinesses, nextCategories, nextDepartments] =
        await Promise.all([
          api<Business[]>(activeUser, "/admin/businesses?limit=100"),
          api<BusinessCategory[]>(activeUser, "/admin/business-categories"),
          api<Department[]>(activeUser, "/departments"),
        ]);
      setBusinesses(nextBusinesses);
      setCategories(nextCategories);
      setDepartments(nextDepartments);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo cargar.");
    } finally {
      setLoadingBusinesses(false);
    }
  }, []);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (activeUser) => {
        setUser(activeUser);
        if (!activeUser) {
          setSession("anonymous");
          return;
        }
        setSession("loading");
        try {
          await api(activeUser, "/admin/me");
          setSession("authorized");
          await loadBusinesses(activeUser);
        } catch {
          setSession("forbidden");
        }
      }),
    [loadBusinesses],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return businesses.filter(
      (business) =>
        (status === "all" || business.status === status) &&
        (!term ||
          business.displayName.toLowerCase().includes(term) ||
          business.owner?.email?.toLowerCase().includes(term)),
    );
  }, [businesses, search, status]);

  async function createBusiness(input: CreateBusinessInput, logo: File | null) {
    if (!user || saving) return;
    setSaving(true);
    setCreateError(null);
    let createdId = createdBusinessId;
    try {
      await createBusinessWithLogo(
        (path, init) => api(user, path, init),
        input,
        logo,
        createdId,
        (id) => {
          createdId = id;
          setCreatedBusinessId(id);
        },
      );
      setShowCreate(false);
      setCreatedBusinessId(null);
      setNotice(`Comercio ${input.displayName} creado correctamente.`);
      await loadBusinesses(user);
    } catch (reason) {
      const detail =
        reason instanceof Error ? reason.message : "No se pudo crear.";
      setCreateError(
        createdId
          ? `El comercio ya fue creado. No se pudo subir el logo: ${detail} Reintenta o continúa sin logo.`
          : detail,
      );
      if (createdId) await loadBusinesses(user);
    } finally {
      setSaving(false);
    }
  }

  async function saveBusinessLogo(file: File | null, remove: boolean) {
    if (!user || !logoBusiness || logoSaving) return;
    setLogoSaving(true);
    setLogoError(null);
    try {
      const path = `/admin/businesses/${encodeURIComponent(logoBusiness.id)}/logo`;
      if (file)
        await api(user, path, { method: "POST", body: logoFormData(file) });
      else if (remove) await api(user, path, { method: "DELETE" });
      setNotice(`Logo de ${logoBusiness.displayName} actualizado.`);
      setLogoBusiness(null);
      await loadBusinesses(user);
    } catch (reason) {
      setLogoError(
        reason instanceof Error
          ? reason.message
          : "No se pudo actualizar el logo.",
      );
    } finally {
      setLogoSaving(false);
    }
  }

  async function updateStatus(business: Business, nextStatus: string) {
    if (!user || nextStatus === business.status) return;
    setError(null);
    try {
      await api(user, `/admin/businesses/${business.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadBusinesses(user);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "No se pudo actualizar.",
      );
    }
  }

  async function updateCategory(business: Business, categoryId: string) {
    if (!user || !categoryId || categoryId === business.category?.id) return;
    setError(null);
    try {
      await api(user, `/admin/businesses/${business.id}/category`, {
        method: "PATCH",
        body: JSON.stringify({ categoryId }),
      });
      setNotice(`Categoría de ${business.displayName} actualizada.`);
      await loadBusinesses(user);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "No se pudo actualizar la categoría.",
      );
    }
  }

  async function resendVerification() {
    if (!user) return;
    setCheckingVerification(true);
    setVerificationMessage(null);
    try {
      await sendEmailVerification(user);
      setVerificationMessage(
        "Correo enviado. Revisa también la carpeta de spam o promociones.",
      );
    } catch (reason) {
      setVerificationMessage(
        reason instanceof Error
          ? reason.message
          : "No se pudo reenviar el correo.",
      );
    } finally {
      setCheckingVerification(false);
    }
  }

  async function checkVerification() {
    if (!user) return;
    setCheckingVerification(true);
    setVerificationMessage(null);
    try {
      await user.reload();
      if (!user.emailVerified) {
        setVerificationMessage(
          "Firebase todavía muestra el correo como no verificado.",
        );
        return;
      }
      await user.getIdToken(true);
      await api(user, "/admin/me");
      setSession("authorized");
      await loadBusinesses(user);
    } catch (reason) {
      setVerificationMessage(
        reason instanceof Error
          ? reason.message
          : "No se pudo validar el acceso.",
      );
    } finally {
      setCheckingVerification(false);
    }
  }

  if (session === "loading") {
    return (
      <div className="loading-page">
        <div className="loader" />
        <p>Validando acceso seguro…</p>
      </div>
    );
  }
  if (session === "anonymous") return <Login />;
  if (session === "forbidden") {
    const needsVerification = user?.emailVerified === false;
    return (
      <main className="access-denied">
        <ShieldCheck size={42} />
        <h1>
          {needsVerification ? "Verifica tu correo" : "Acceso no autorizado"}
        </h1>
        <p>
          {needsVerification
            ? `La cuenta ${user?.email} ya existe, pero Firebase aún no confirmó su correo.`
            : `La cuenta ${user?.email} no pertenece a los administradores de producto.`}
        </p>
        {verificationMessage && (
          <div className="alert success">{verificationMessage}</div>
        )}
        {needsVerification && (
          <div className="verification-actions">
            <button
              className="primary-button"
              disabled={checkingVerification}
              onClick={() => void resendVerification()}
            >
              Reenviar correo de verificación
            </button>
            <button
              className="secondary-button"
              disabled={checkingVerification}
              onClick={() => void checkVerification()}
            >
              Ya verifiqué mi correo
            </button>
          </div>
        )}
        <button className="text-button" onClick={() => void signOut(auth)}>
          Usar otra cuenta
        </button>
      </main>
    );
  }

  const activeCount = businesses.filter(
    ({ status: value }) => value === "active",
  ).length;
  const customerCount = businesses.reduce(
    (sum, item) => sum + item.counts.customers,
    0,
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="logo">
          <span>Y</span>
          <div>
            <strong>Yapita</strong>
            <small>Admin de producto</small>
          </div>
        </div>
        <nav>
          <button
            className={`nav-item ${view === "businesses" ? "active" : ""}`}
            onClick={() => setView("businesses")}
          >
            <Building2 size={19} />
            Comercios
          </button>
          <button
            className={`nav-item ${view === "claims" ? "active" : ""}`}
            onClick={() => setView("claims")}
          >
            <MessageSquare size={19} />
            Reclamos
          </button>
          <button
            className={`nav-item ${view === "legal" ? "active" : ""}`}
            onClick={() => setView("legal")}
          >
            <FileText size={19} />
            Términos y privacidad
          </button>
        </nav>
        <div className="sidebar-user">
          <CircleUserRound size={30} />
          <div>
            <strong>{user?.displayName || "Administrador"}</strong>
            <small>{user?.email}</small>
          </div>
          <button onClick={() => void signOut(auth)} title="Cerrar sesión">
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="content">
        {view === "claims" && user && <ClaimsView user={user} />}
        {view === "legal" && user && <LegalDocumentsView user={user} />}
        {view === "businesses" && (
        <>
        <header className="page-header">
          <div>
            <p className="eyebrow">OPERACIONES</p>
            <h1>Comercios</h1>
            <p className="muted">
              Administra las cuentas que forman parte de Yapita.
            </p>
          </div>
          <button
            className="primary-button"
            onClick={() => {
              setCreateError(null);
              setCreatedBusinessId(null);
              setShowCreate(true);
            }}
          >
            <Plus size={18} />
            Nuevo comercio
          </button>
        </header>
        {notice && <div className="alert success">{notice}</div>}
        {error && <div className="alert error">{error}</div>}
        <section className="metrics">
          <article>
            <div className="metric-icon purple">
              <Store />
            </div>
            <div>
              <strong>{businesses.length}</strong>
              <span>Comercios totales</span>
            </div>
          </article>
          <article>
            <div className="metric-icon green">
              <ShieldCheck />
            </div>
            <div>
              <strong>{activeCount}</strong>
              <span>Activos</span>
            </div>
          </article>
          <article>
            <div className="metric-icon orange">
              <Users />
            </div>
            <div>
              <strong>{customerCount}</strong>
              <span>Clientes conectados</span>
            </div>
          </article>
        </section>
        <section className="business-panel">
          <div className="toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar comercio o propietario…"
              />
            </div>
            <div className="select-wrap">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="all">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="draft">Borradores</option>
                <option value="suspended">Suspendidos</option>
                <option value="archived">Archivados</option>
              </select>
              <ChevronDown size={16} />
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Comercio</th>
                  <th>Categoría</th>
                  <th>Propietario</th>
                  <th>Actividad</th>
                  <th>Estado</th>
                  <th>Creado</th>
                </tr>
              </thead>
              <tbody>
                {loadingBusinesses && (
                  <tr>
                    <td colSpan={6} className="empty-cell">
                      Cargando comercios…
                    </td>
                  </tr>
                )}
                {!loadingBusinesses && filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="empty-cell">
                      No hay comercios que coincidan.
                    </td>
                  </tr>
                )}
                {filtered.map((business) => (
                  <tr key={business.id}>
                    <td>
                      <div className="business-cell">
                        <span
                          style={{
                            background: business.brandColor ?? "#7c3aed",
                          }}
                        >
                          {business.logoUrl ? (
                            <img
                              src={business.logoUrl}
                              alt={`Logo de ${business.displayName}`}
                            />
                          ) : (
                            business.displayName.charAt(0)
                          )}
                        </span>
                        <div>
                          <strong>{business.displayName}</strong>
                          <small>{business.slug}</small>
                          {business.status !== "archived" && (
                            <button
                              className="text-button business-logo-button"
                              onClick={() => {
                                setLogoError(null);
                                setLogoBusiness(business);
                              }}
                            >
                              Editar logo
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <select
                        aria-label={`Categoría de ${business.displayName}`}
                        className={`category-select ${business.category ? "" : "missing"}`}
                        value={business.category?.id ?? ""}
                        onChange={(e) =>
                          void updateCategory(business, e.target.value)
                        }
                      >
                        <option value="" disabled>
                          Sin categoría
                        </option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <strong className="table-main">
                        {business.owner?.fullName ?? "Sin propietario"}
                      </strong>
                      <small>{business.owner?.email ?? "—"}</small>
                    </td>
                    <td>
                      <strong className="table-main">
                        {business.counts.customers} clientes
                      </strong>
                      <small>
                        {business.counts.programs} programas ·{" "}
                        {business.counts.locations} sucursales
                      </small>
                    </td>
                    <td>
                      <select
                        className={`status-select ${business.status}`}
                        value={business.status}
                        onChange={(e) =>
                          void updateStatus(business, e.target.value)
                        }
                      >
                        <option value="active">Activo</option>
                        <option value="draft">Borrador</option>
                        <option value="suspended">Suspendido</option>
                        <option value="archived">Archivado</option>
                      </select>
                    </td>
                    <td>
                      {new Date(business.createdAt).toLocaleDateString("es-BO")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        </>
        )}
      </main>
      {showCreate && (
        <CreateBusinessModal
          created={!!createdBusinessId}
          categories={categories}
          departments={departments}
          saving={saving}
          error={createError}
          onClose={() => {
            if (!saving) setShowCreate(false);
          }}
          onCreate={createBusiness}
        />
      )}
      {logoBusiness && (
        <BusinessLogoModal
          business={logoBusiness}
          saving={logoSaving}
          error={logoError}
          onSave={saveBusinessLogo}
          onClose={() => {
            if (!logoSaving) setLogoBusiness(null);
          }}
        />
      )}
    </div>
  );
}
