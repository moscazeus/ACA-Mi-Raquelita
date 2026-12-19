import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Coffee,
  CalendarDays,
  MapPin,
  Tag,
  ArrowRight,
  Clock,
  Users,
  AlertCircle,
  Settings,
  Lock,
  UtensilsCrossed,
} from 'lucide-react';
import { getDashboard } from '../services/api';
import { useAuth } from '../context/AuthContext';

const badgeEstado = {
  Confirmada: 'bg-emerald-100 text-emerald-800',
  Pendiente: 'bg-amber-100 text-amber-800',
  Cancelada: 'bg-rose-100 text-rose-800',
};

export default function Dashboard() {
  const { esAdmin, cargandoAuth } = useAuth();
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cargandoAuth) return;

    const cargar = async () => {
      setCargando(true);
      try {
        const res = await getDashboard();
        setDatos(res.data.datos);
        setError('');
      } catch (err) {
        setError(
          'No se pudo conectar con el servidor Backend (puerto 3001). Verifica que esté encendido.'
        );
      } finally {
        setCargando(false);
      }
    };

    cargar();
  }, [esAdmin, cargandoAuth]);

  if (cargando || cargandoAuth) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="font-medium text-stone-600">
          Cargando panel de Mirador y Café Mi Raquelita...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
        <div className="flex items-center gap-3 font-semibold">
          <AlertCircle className="h-5 w-5" />
          <span>Error de conexión</span>
        </div>
        <p className="mt-2 text-sm">{error}</p>
      </div>
    );
  }

  const tarjetas = [
    {
      titulo: 'Productos en Carta',
      valor: Number(datos.productos.total_productos || 0),
      detalle: `${Number(datos.productos.productos_disponibles || 0)} disponibles hoy`,
      icon: Coffee,
      color: 'bg-amber-100 text-amber-800',
    },
    {
      titulo: 'Categorías Activas',
      valor: Number(datos.categorias.total_categorias || 0),
      detalle: 'Cafés, métodos, platos y postres',
      icon: Tag,
      color: 'bg-stone-200 text-stone-800',
    },
    {
      titulo: 'Zonas del Mirador',
      valor: Number(datos.zonas.total_zonas || 0),
      detalle: `Aforo total: ${Number(datos.zonas.aforo_total || 0)} personas`,
      icon: MapPin,
      color: 'bg-emerald-100 text-emerald-800',
    },
    {
      titulo: esAdmin ? 'Reservas Registradas' : 'Reservas en el Mirador',
      valor: Number(datos.reservas.total_reservas || 0),
      detalle: esAdmin
        ? `${Number(datos.reservas.confirmadas || 0)} confirmadas · ${Number(datos.reservas.pendientes || 0)} pendientes`
        : 'Consulta cupos en vivo y reserva sin cuenta',
      icon: CalendarDays,
      color: 'bg-sky-100 text-sky-800',
    },
  ];

  const proximasReservas = datos.proximas_reservas || [];

  return (
    <div className="space-y-8">
      {/* Banner principal */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-stone-900 via-amber-950 to-stone-900 p-8 text-white shadow-lg sm:p-10">
        <div className="max-w-2xl">
          <span className="inline-block rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
            {esAdmin ? 'Panel de Administración Activo' : 'Mirador y Café de Especialidad'}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Mirador y Café Mi Raquelita
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-stone-300 sm:text-base">
            {esAdmin
              ? 'Administra en tiempo real nuestra carta de cafés de especialidad, métodos filtrados, gastronomía al barril y la agenda de reservas en las zonas panorámicas del mirador.'
              : 'Disfruta cafés de origen, métodos filtrados y gastronomía al barril con vista panorámica. Explora nuestra carta digital, arma tu pedido por WhatsApp o reserva tu mesa.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/carta"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-500"
            >
              Ver Carta Digital
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/reservas"
              className="inline-flex items-center gap-2 rounded-xl border border-stone-600 bg-stone-800/60 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800"
            >
              {esAdmin ? 'Gestionar Reservas' : 'Reservar Mesa'}
            </Link>
            {esAdmin && (
              <Link
                to="/admin-carta"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-600/20 px-5 py-2.5 text-sm font-semibold text-amber-200 transition hover:bg-amber-600/30"
              >
                <Settings className="h-4 w-4" />
                Gestionar Carta
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Tarjetas de métricas en tiempo real */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tarjetas.map(({ titulo, valor, detalle, icon: Icon, color }) => (
          <div
            key={titulo}
            className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-stone-500">{titulo}</p>
              <div className={`rounded-xl p-2.5 ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-stone-900">{valor}</p>
            <p className="mt-1 text-xs text-stone-500">{detalle}</p>
          </div>
        ))}
      </section>

      {/* Próximas reservas (solo Admin) o Accesos para clientes (Público) */}
      {esAdmin ? (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Próximas Reservas en el Mirador
              </h2>
              <p className="text-xs text-stone-500">
                Datos consultados directamente desde MySQL (vista exclusiva de administrador)
              </p>
            </div>
            <Link
              to="/reservas"
              className="text-sm font-semibold text-amber-700 hover:text-amber-800"
            >
              Ver todas →
            </Link>
          </div>

          {proximasReservas.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500">
              No hay reservas registradas todavía.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                    <th className="py-3 pr-4">Cliente</th>
                    <th className="py-3 pr-4">Zona</th>
                    <th className="py-3 pr-4">Fecha y Hora</th>
                    <th className="py-3 pr-4">Personas</th>
                    <th className="py-3">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {proximasReservas.map((r) => (
                    <tr key={r.id_reserva} className="hover:bg-stone-50">
                      <td className="py-3 pr-4 font-semibold text-stone-900">
                        {r.nombre_cliente}
                      </td>
                      <td className="py-3 pr-4 text-stone-600">{r.zona_nombre}</td>
                      <td className="py-3 pr-4 text-stone-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                          {r.fecha_reserva} · {r.hora_reserva}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-stone-600">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-stone-400" />
                          {r.numero_personas}
                        </span>
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            badgeEstado[r.estado] || 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          {r.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-100 p-2.5 text-amber-700">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-stone-900">
                Pide fácil desde la Carta Digital
              </h2>
            </div>
            <p className="mt-2 text-sm text-stone-600">
              Agrega tus cafés, métodos filtrados o platos favoritos al carrito y envía tu pedido
              directo a nuestro WhatsApp Business sin crear cuenta.
            </p>
            <Link
              to="/carta"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 hover:text-amber-800"
            >
              Ir a la Carta Digital <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <div>
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-stone-900">
                  Reserva tu Zona en Tiempo Real
                </h2>
              </div>
              <p className="mt-2 text-sm text-stone-600">
                Revisa cuántos cupos libres quedan en el Mirador Principal, Terraza Café o Zona
                Cubierta para la fecha que prefieras y aparta tu lugar al instante.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <Link
                to="/reservas"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Consultar disponibilidad <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-1 text-xs font-medium text-stone-400 hover:text-stone-700"
              >
                <Lock className="h-3.5 w-3.5" />
                Acceso Administrador
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}