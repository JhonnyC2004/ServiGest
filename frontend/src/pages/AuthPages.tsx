import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, CircleAlert, CornerDownLeft, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { ApiRequestError, apiRequest } from '@/api/admin';
import { useAuth, type AuthSession, type UserRole } from '@/auth/AuthContext';
import { Button } from '@/components/ui/button';
import PanelMarca from '@/components/PanelMarca';

const fieldClass = 'campo mt-1 h-10 px-3 text-sm';
const labelClass = 'block text-sm font-medium';
const linkClass = 'block w-fit rounded-sm text-sm text-accent-text hover:underline max-md:py-2';
const quietLinkClass = 'rounded-sm text-muted-foreground underline-offset-3 transition-colors hover:text-foreground hover:underline';
const primaryClass = 'h-10 w-full';
const hintClass = 'mt-1 block text-xs font-normal text-muted-foreground';
const passwordRule = 'Mínimo 8 caracteres, con una letra y un número.';

const rolResumen: Record<UserRole, string> = {
  admin: 'Entras como administrador: gestionas usuarios, clientes, técnicos y catálogos, y consultas los indicadores.',
  coordinador: 'Entras como coordinador: apruebas y asignas solicitudes, vigilas los plazos y las cierras.',
  tecnico: 'Entras como técnico: atiendes las solicitudes que te asignan y documentas su resolución.',
  cliente: 'Entras como cliente: registras solicitudes, sigues su estado y respondes cuando te piden información.',
};

// Dos paneles dentro de un marco (plantilla en docs/ux/rediseno/login.html).
function AuthLayout({ title, description, children, wide = false }: { title: string; description?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-dvh bg-background">
      <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        <div className="flex min-w-0 flex-col px-5 pt-3 pb-4 lg:px-8 lg:pt-6 lg:pb-6">
          <div className="flex h-9 items-center">
            <Link to="/" className="group -ml-1 inline-flex items-center gap-1 rounded-md px-1 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground">
              <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" strokeWidth={1.75} aria-hidden="true" />
              Inicio
            </Link>
          </div>
          <main className="grid flex-1 grid-cols-[minmax(0,1fr)] place-items-center py-10">
            {/* La clave por título vuelve a montar el bloque al cambiar de paso: anima y aplica autoFocus. */}
            <div key={title} className={`tab-panel-enter w-full ${wide ? 'max-w-[420px]' : 'max-w-[400px]'}`}>
              <h1 className="text-center text-[34px] leading-[38px] tracking-[-0.025em] md:text-[42px] md:leading-[46px] font-display font-normal text-balance bg-linear-to-br from-foreground from-30% to-foreground/55 bg-clip-text pb-[0.06em] text-transparent">{title}</h1>
              {description ? <p className="mt-2 mb-8 text-center text-sm text-pretty text-muted-foreground">{description}</p> : <div className="mb-8" />}
              {children}
            </div>
          </main>
        </div>
        <PanelMarca />
      </div>
    </div>
  );
}

function getErrorMessage(error: unknown) {
  if (error instanceof ApiRequestError && error.code === 'CREDENCIALES_INVALIDAS') {
    return 'Correo o contraseña incorrectos.';
  }
  if (error instanceof ApiRequestError && error.code === 'CONFIGURACION_COMPLETADA') {
    return 'La configuración inicial ya fue completada. Inicia sesión con tu cuenta.';
  }
  return error instanceof Error ? error.message : 'No se pudo completar la solicitud.';
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [setupRequired, setSetupRequired] = useState(false);
  const [setupStatusError, setSetupStatusError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const detectCapsLock = (event: KeyboardEvent<HTMLInputElement>) => setCapsLock(event.getModifierState('CapsLock'));
  const notice = typeof location.state?.notice === 'string' ? location.state.notice : '';

  useEffect(() => {
    let active = true;
    apiRequest<{ data: { setupRequired: boolean } }>('/auth/setup-status')
      .then(({ data }) => {
        if (active) setSetupRequired(data.setupRequired);
      })
      .catch(() => {
        if (active) setSetupStatusError('No se pudo consultar la configuración inicial. Comprueba que la API esté disponible.');
      });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const user = await login(String(form.get('email')), String(form.get('password')));
      const destination = user.debeCambiarPassword ? '/primer-acceso' : location.state?.from?.pathname || '/inicio';
      navigate(destination, { replace: true });
    } catch (loginError) {
      setError(getErrorMessage(loginError));
      // Lo habitual es haber fallado la clave: queda seleccionada para escribirla de nuevo sin borrar.
      passwordRef.current?.focus();
      passwordRef.current?.select();
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Iniciar sesión">
      <form className="space-y-[18px]" onSubmit={submit}>
        {notice && <p role="status" className="aviso aviso-alerta">{notice}</p>}
        {error && <p role="alert" className="aviso aviso-error flex items-start gap-2"><CircleAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{error}</p>}
        <label className={labelClass}>Correo electrónico<input className={fieldClass} name="email" type="email" autoComplete="username" placeholder="nombre@empresa.com" autoFocus required maxLength={160} aria-invalid={Boolean(error) || undefined} /></label>
        <div>
          {/* El enlace va después del campo en el código para que Tab pase del correo a la contraseña; la rejilla lo sube junto a la etiqueta. */}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3">
            <label htmlFor="login-password" className={`${labelClass} col-start-1 row-start-1`}>Contraseña</label>
          <div className="relative col-span-2 row-start-2 mt-1">
            <input ref={passwordRef} id="login-password" onKeyDown={detectCapsLock} onKeyUp={detectCapsLock} onBlur={() => setCapsLock(false)} className="campo h-10 pr-11 pl-3 text-sm" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Tu contraseña" required aria-invalid={Boolean(error) || undefined} />
            {/* Nombre como texto oculto y no como aria-label: así getByLabel('Contraseña') sigue encontrando solo el campo. */}
            <button type="button" aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)} className="absolute top-1 right-1 grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
              {showPassword ? <EyeOff className="size-4" strokeWidth={1.75} aria-hidden="true" /> : <Eye className="size-4" strokeWidth={1.75} aria-hidden="true" />}
              <span className="sr-only">Mostrar contraseña</span>
            </button>
          </div>
            <Link className={`${quietLinkClass} col-start-2 row-start-1 text-[13px] max-md:py-2`} to="/recuperar">Olvidé mi contraseña</Link>
          </div>
          {capsLock && <p role="status" className="mt-1.5 text-xs text-[var(--tone-warning-fg)]">Bloq Mayús está activado.</p>}
        </div>
        <Button type="submit" className={`${primaryClass} mt-1.5`} disabled={busy}>
          {busy
            ? <><LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />Validando...</>
            : <>Entrar<CornerDownLeft className="size-3.5 opacity-50 max-md:hidden" aria-hidden="true" /></>}
        </Button>
      </form>
      <div className="mt-6 grid justify-items-center gap-2 text-center text-[13px] text-muted-foreground">
        {setupRequired
          ? <Link className="rounded-sm font-medium text-foreground underline decoration-input underline-offset-3 hover:decoration-current max-md:py-2" to="/configurar">Primera vez: crear administrador inicial</Link>
          : <p>¿No tienes cuenta? Pídela a tu administrador.</p>}
        {setupStatusError && <p role="status">{setupStatusError}</p>}
      </div>
    </AuthLayout>
  );
}

export function InitialSetupPage() {
  const { establishSession } = useAuth();
  const navigate = useNavigate();
  const [setupRequired, setSetupRequired] = useState<boolean | null>(null);
  const [statusError, setStatusError] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<{ data: { setupRequired: boolean } }>('/auth/setup-status')
      .then(({ data }) => {
        if (active) setSetupRequired(data.setupRequired);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setStatusError(requestError instanceof Error ? requestError.message : 'No se pudo consultar la configuración inicial.');
      });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password'));
    if (password !== String(form.get('confirmPassword'))) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setBusy(true);
    try {
      const response = await apiRequest<{ data: AuthSession }>('/auth/setup', {
        method: 'POST',
        body: JSON.stringify({
          nombre,
          email,
          password,
        }),
      });
      // El backend devuelve la sesión junto con el alta para evitar pedir otro inicio de sesión.
      establishSession(response.data);
      navigate('/inicio', { replace: true });
    } catch (requestError) {
      const message = getErrorMessage(requestError);
      setError(message);
      // shortcut: la API no indica el campo; se deduce del mensaje. Usar el campo cuando el error lo incluya.
      if (/nombre|correo|email/i.test(message) && !/contraseña/i.test(message)) setStep(1);
    } finally {
      setBusy(false);
    }
  }

  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setStep(2);
  }

  if (statusError) {
    return <AuthLayout title="No se pudo iniciar la configuración" description="Comprueba que el backend esté disponible.">
      <p role="alert" className="aviso aviso-error mb-4">{statusError}</p>
      <Link className={linkClass} to="/login">Volver al inicio de sesión</Link>
    </AuthLayout>;
  }
  if (setupRequired === false) return <Navigate to="/login" replace />;
  if (setupRequired === null) {
    return <AuthLayout title="Configuración inicial" description="Comprobando si aún no existe un administrador...">
      <p role="status" className="text-sm text-muted-foreground">Un momento...</p>
    </AuthLayout>;
  }

  return (
    <AuthLayout
      wide
      title={step === 1 ? 'Crear administrador inicial' : 'Elige una contraseña'}
      description={step === 1
        ? 'Es la primera cuenta de ServiGest: con ella podrás crear usuarios, clientes, técnicos y catálogos.'
        : `La usarás con ${email} cada vez que inicies sesión.`}
    >
      <div className="mb-6">
        <p className="text-xs font-medium text-muted-foreground">Paso {step} de 2</p>
        <div aria-hidden="true" className="mt-2 flex gap-1">
          <span className="h-0.5 flex-1 rounded-full bg-primary" />
          <span className={`h-0.5 flex-1 rounded-full ${step === 2 ? 'bg-primary' : 'bg-input'}`} />
        </div>
      </div>
      {error && <p role="alert" className="aviso aviso-error mb-4">{error}</p>}
      {step === 1 ? (
        <form className="space-y-4" onSubmit={next}>
          <label className={labelClass}>Nombre<input className={fieldClass} name="nombre" autoComplete="name" required maxLength={120} autoFocus value={nombre} onChange={(event) => setNombre(event.target.value)} /></label>
          <label className={labelClass}>Correo electrónico<input className={fieldClass} name="email" type="email" autoComplete="email" required maxLength={160} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <Button type="submit" className={primaryClass}>Continuar</Button>
          <Link className={linkClass} to="/login">Volver al inicio de sesión</Link>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <label className={labelClass}>Contraseña<input className={fieldClass} name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} pattern="(?=.*[A-Za-z])(?=.*\d).{8,72}" required autoFocus /><span className={hintClass}>{passwordRule}</span></label>
          <label className={labelClass}>Confirmar contraseña<input className={fieldClass} name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></label>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="h-10 md:h-9" disabled={busy} onClick={() => { setError(''); setStep(1); }}>Atrás</Button>
            <Button type="submit" className="h-10 flex-1 md:h-9" disabled={busy}>{busy ? 'Creando cuenta...' : 'Crear y entrar'}</Button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest('/auth/forgot', { method: 'POST', body: JSON.stringify({ email: form.get('email') }) });
      setSent(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Recuperar contraseña" description="Te indicaremos cómo continuar si la cuenta está registrada.">
      {sent ? (
        <div className="space-y-4">
          <p role="status" className="aviso aviso-ok">Si el correo está registrado, recibirás instrucciones para recuperar el acceso.</p>
          <p className="text-sm text-muted-foreground">En desarrollo, el enlace se imprime en la consola del backend.</p>
          <Link className={linkClass} to="/login">Volver a iniciar sesión</Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          {error && <p role="alert" className="aviso aviso-error">{error}</p>}
          <label className={labelClass}>Correo electrónico<input className={fieldClass} name="email" type="email" autoComplete="email" required maxLength={160} /></label>
          <Button type="submit" className={primaryClass} disabled={busy}>{busy ? 'Enviando...' : 'Solicitar enlace'}</Button>
          <Link className={linkClass} to="/login">Volver a iniciar sesión</Link>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') ?? '';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get('newPassword'));
    if (newPassword !== String(form.get('confirmPassword'))) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/auth/reset', { method: 'POST', body: JSON.stringify({ token, newPassword }) });
      navigate('/login', { replace: true, state: { notice: 'Contraseña actualizada. Ya puedes iniciar sesión.' } });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Crear contraseña nueva" description="Usa al menos 8 caracteres, una letra y un número.">
      {!token ? (
        <p role="alert" className="aviso aviso-error">El enlace no incluye un token válido.</p>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          {error && <p role="alert" className="aviso aviso-error">{error}</p>}
          <label className={labelClass}>Nueva contraseña<input className={fieldClass} name="newPassword" type="password" minLength={8} maxLength={72} pattern="(?=.*[A-Za-z])(?=.*\d).{8,72}" autoComplete="new-password" required /></label>
          <label className={labelClass}>Confirmar contraseña<input className={fieldClass} name="confirmPassword" type="password" minLength={8} maxLength={72} autoComplete="new-password" required /></label>
          <Button type="submit" className={primaryClass} disabled={busy}>{busy ? 'Guardando...' : 'Guardar contraseña'}</Button>
        </form>
      )}
    </AuthLayout>
  );
}

export function PasswordChangePage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!user?.debeCambiarPassword) return <Navigate to="/inicio" replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get('newPassword'));
    if (newPassword !== String(form.get('confirmPassword'))) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setBusy(true);
    try {
      const response = await apiRequest<{ data: typeof user }>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ newPassword }),
      });
      if (response.data) setUser(response.data);
      navigate('/inicio', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout wide title={`Te damos la bienvenida, ${user.nombre}`} description={rolResumen[user.rol]}>
      <form className="space-y-4 border-t pt-5" onSubmit={submit}>
        <p className="text-sm">Antes de continuar, cambia la contraseña temporal por una personal.</p>
        {error && <p role="alert" className="aviso aviso-error">{error}</p>}
        <label className={labelClass}>Nueva contraseña<input className={fieldClass} name="newPassword" type="password" minLength={8} maxLength={72} pattern="(?=.*[A-Za-z])(?=.*\d).{8,72}" autoComplete="new-password" required autoFocus /><span className={hintClass}>{passwordRule}</span></label>
        <label className={labelClass}>Confirmar contraseña<input className={fieldClass} name="confirmPassword" type="password" minLength={8} maxLength={72} autoComplete="new-password" required /></label>
        <Button type="submit" className={primaryClass} disabled={busy}>{busy ? 'Guardando...' : 'Guardar y entrar'}</Button>
      </form>
    </AuthLayout>
  );
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get('currentPassword') ?? '');
    const newPassword = String(form.get('newPassword') ?? '');
    const values: Record<string, string | null> = {
      nombre: String(form.get('nombre')),
      telefono: String(form.get('telefono') ?? '') || null,
    };
    if (newPassword) {
      values.currentPassword = currentPassword;
      values.newPassword = newPassword;
    }
    if (newPassword && newPassword !== String(form.get('confirmPassword'))) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/auth/me', { method: 'PATCH', body: JSON.stringify(values) });
      await refreshUser();
      setNotice('Perfil actualizado.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="max-w-2xl" onSubmit={submit}>
      <h1 className="text-lg font-semibold tracking-tight">Mi perfil</h1>
      <p className="text-sm text-muted-foreground">Actualiza tus datos. El rol solo puede cambiarlo un administrador.</p>
      {error && <p role="alert" className="aviso aviso-error mt-4">{error}</p>}
      {notice && <p role="status" className="aviso aviso-ok mt-4">{notice}</p>}
      <section className="mt-6 grid gap-x-8 gap-y-3 border-t py-6 md:grid-cols-[12rem_minmax(0,22.5rem)]">
        <h2 className="text-sm font-medium">Datos personales</h2>
        <div className="space-y-4">
          <label className={labelClass}>Nombre<input className={fieldClass} name="nombre" required maxLength={120} defaultValue={user?.nombre ?? ''} /></label>
          <label className={labelClass}>Correo<input className={`${fieldClass} opacity-70`} value={user?.email ?? ''} readOnly /></label>
          <label className={labelClass}>Teléfono<input className={fieldClass} name="telefono" maxLength={20} defaultValue={user?.telefono ?? ''} /></label>
        </div>
      </section>
      <section className="grid gap-x-8 gap-y-3 border-t py-6 md:grid-cols-[12rem_minmax(0,22.5rem)]">
        <h2 className="text-sm font-medium">Cambiar contraseña (opcional)</h2>
        <div className="space-y-4">
          <label className={labelClass}>Contraseña actual<input className={fieldClass} name="currentPassword" type="password" autoComplete="current-password" /></label>
          <label className={labelClass}>Nueva contraseña<input className={fieldClass} name="newPassword" type="password" minLength={8} maxLength={72} pattern="(?=.*[A-Za-z])(?=.*\d).{8,72}" autoComplete="new-password" /><span className={hintClass}>{passwordRule}</span></label>
          <label className={labelClass}>Confirmar nueva contraseña<input className={fieldClass} name="confirmPassword" type="password" autoComplete="new-password" /></label>
        </div>
      </section>
      <div className="border-t pt-4">
        <Button type="submit" disabled={busy}>{busy ? 'Guardando...' : 'Guardar cambios'}</Button>
      </div>
    </form>
  );
}
