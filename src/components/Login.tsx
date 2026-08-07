import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { FormEvent, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { auth } from '../firebase';

export default function Login() {
  const [mode, setMode] = useState<'login' | 'activate'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === 'activate') {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email.trim().toLowerCase(),
          password,
        );
        await sendEmailVerification(credential.user);
        await signOut(auth);
        setMode('login');
        setNotice(
          'Revisa tu correo y completa la verificación antes de entrar.',
        );
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (reason) {
      const code =
        typeof reason === 'object' && reason && 'code' in reason
          ? String(reason.code)
          : '';
      setError(
        code === 'auth/invalid-credential'
          ? 'Correo o contraseña incorrectos.'
          : code === 'auth/email-already-in-use'
            ? 'La cuenta ya existe. Inicia sesión.'
            : reason instanceof Error
              ? reason.message
              : 'No fue posible autenticar la cuenta.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <div className="brand-mark">Y</div>
        <p className="eyebrow">YAPITA · OPERACIONES</p>
        <h1>El centro de control de tu red de comercios.</h1>
        <p>
          Crea negocios, asigna propietarios y supervisa el crecimiento de la
          plataforma desde un solo lugar.
        </p>
        <div className="security-note">
          <ShieldCheck size={20} />
          Acceso exclusivo para administradores autorizados.
        </div>
      </section>
      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit}>
          <div>
            <p className="eyebrow">ADMIN DE PRODUCTO</p>
            <h2>{mode === 'login' ? 'Bienvenido' : 'Activar acceso inicial'}</h2>
            <p className="muted">
              {mode === 'login'
                ? 'Ingresa con tu cuenta Firebase de Yapita.'
                : 'Sólo los correos incluidos en la allowlist podrán usar el portal.'}
            </p>
          </div>
          {notice && <div className="alert success">{notice}</div>}
          {error && <div className="alert error">{error}</div>}
          <label>
            Correo
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nombre@yapita.com"
            />
          </label>
          <label>
            Contraseña
            <input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Mínimo 6 caracteres"
            />
          </label>
          <button className="primary-button" disabled={loading}>
            {loading
              ? 'Procesando…'
              : mode === 'login'
                ? 'Ingresar'
                : 'Crear cuenta y verificar'}
            {!loading && <ArrowRight size={18} />}
          </button>
          <button
            type="button"
            className="text-button"
            onClick={() =>
              setMode(mode === 'login' ? 'activate' : 'login')
            }
          >
            {mode === 'login'
              ? 'Primera vez: activar mi acceso'
              : 'Ya tengo una cuenta'}
          </button>
        </form>
      </section>
    </main>
  );
}
