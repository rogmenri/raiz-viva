import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router';
import { z } from 'zod';
import { useSession } from '../auth/session';
import { ErrorBox } from '../components/ui';

const loginSchema = z.object({
  email: z.email('Escribe un correo válido'),
  password: z.string().min(1, 'Escribe tu contraseña'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Escribe tu nombre'),
  email: z.email('Escribe un correo válido'),
  password: z.string().min(8, 'Usa al menos 8 caracteres'),
  role: z.enum(['HOBBYIST', 'NURSERY', 'CLUB']),
  city: z.string().optional(),
});

type Values = z.infer<typeof registerSchema>;

const ROLES = [
  { value: 'HOBBYIST', label: 'Aficionado' },
  { value: 'NURSERY', label: 'Vivero' },
  { value: 'CLUB', label: 'Club o maestro' },
] as const;

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { isLoggedIn, login, register: signUp } = useSession();
  const location = useLocation();
  const [error, setError] = useState<unknown>(null);
  const isLogin = mode === 'login';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver((isLogin ? loginSchema : registerSchema) as typeof registerSchema),
    defaultValues: { role: 'HOBBYIST' },
  });

  if (isLoggedIn) {
    const from = (location.state as { from?: string } | null)?.from ?? '/coleccion';
    return <Navigate to={from} replace />;
  }

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      if (isLogin) await login(v.email, v.password);
      else await signUp({ ...v, city: v.city || undefined });
    } catch (err) {
      setError(err);
    }
  });

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-6 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <img src="/icon.svg" alt="" className="size-16" />
        <p className="m-0 text-[13px] font-semibold tracking-[0.06em] text-bark uppercase">Raíz Viva</p>
        <h1 className="h1 m-0">{isLogin ? 'Bienvenido de vuelta' : 'Crea tu cuenta'}</h1>
        <p className="m-0 text-sm text-muted">
          Cuida la salud de tus bonsáis y véndelos cuando tú lo decidas.
        </p>
      </div>

      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {!isLogin && (
          <div>
            <label className="label" htmlFor="name">
              Nombre
            </label>
            <input id="name" className="field" autoComplete="name" {...register('name')} />
            {errors.name && <p className="mt-1 mb-0 text-xs text-check-fg">{errors.name.message}</p>}
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">
            Correo
          </label>
          <input id="email" type="email" className="field" autoComplete="email" {...register('email')} />
          {errors.email && <p className="mt-1 mb-0 text-xs text-check-fg">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="password">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            className="field"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            {...register('password')}
          />
          {errors.password && <p className="mt-1 mb-0 text-xs text-check-fg">{errors.password.message}</p>}
        </div>
        {!isLogin && (
          <>
            <fieldset className="m-0 border-0 p-0">
              <legend className="label">¿Cómo usarás Raíz Viva?</legend>
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map((r) => (
                  <label
                    key={r.value}
                    className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-white px-2 text-center text-sm font-medium has-checked:border-moss has-checked:bg-moss has-checked:text-white"
                  >
                    <input type="radio" value={r.value} className="sr-only" {...register('role')} />
                    {r.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label className="label" htmlFor="city">
                Ciudad <span className="font-normal text-muted">(opcional)</span>
              </label>
              <input id="city" className="field" autoComplete="address-level2" {...register('city')} />
            </div>
          </>
        )}

        <ErrorBox error={error} />
        <button type="submit" className="btn-primary mt-1" disabled={isSubmitting}>
          {isSubmitting ? 'Un momento…' : isLogin ? 'Entrar' : 'Crear cuenta'}
        </button>
      </form>

      <p className="m-0 text-center text-sm text-muted">
        {isLogin ? '¿Aún no tienes cuenta? ' : '¿Ya tienes cuenta? '}
        <Link to={isLogin ? '/registro' : '/login'} className="font-semibold text-moss">
          {isLogin ? 'Regístrate' : 'Entra'}
        </Link>
      </p>
    </div>
  );
}

export const LoginPage = () => <AuthPage mode="login" />;
export const RegisterPage = () => <AuthPage mode="register" />;
