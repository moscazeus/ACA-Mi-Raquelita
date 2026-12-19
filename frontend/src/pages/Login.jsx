import { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Coffee,
  Lock,
  User,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { esAdmin, iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const destino = location.state?.from || '/admin-carta';

  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (esAdmin) {
      navigate(destino, { replace: true });
    }
  }, [esAdmin, destino, navigate]);

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!usuario.trim() || !password) {
      setError('Ingresa tu usuario y contraseña de administrador.');
      return;
    }

    setEnviando(true);
    try {
      await iniciarSesion(usuario.trim(), password);
      navigate(destino, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          'No se pudo iniciar sesión. Verifica tus credenciales.'
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-600 text-white shadow">
            <Coffee className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-stone-900">
            Acceso Administrador
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Inicia sesión para gestionar la carta, categorías y agenda completa de reservas.
          </p>
        </div>

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={manejarSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Usuario
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                autoComplete="username"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                placeholder="Ingresa tu usuario"
                className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Contraseña
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type={verPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-10 text-sm outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
              />
              <button
                type="button"
                onClick={() => setVerPassword(!verPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                aria-label="Mostrar u ocultar contraseña"
              >
                {verPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-amber-700 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {enviando ? 'Verificando...' : 'Ingresar al Panel'}
          </button>
        </form>

        <div className="mt-6 border-t border-stone-100 pt-4 text-center">
          <p className="text-xs text-stone-500">
            ¿Eres visitante? No necesitas cuenta para ver la carta o reservar tu mesa.
          </p>
          <Link
            to="/carta"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a la Carta Digital
          </Link>
        </div>
      </div>
    </div>
  );
}