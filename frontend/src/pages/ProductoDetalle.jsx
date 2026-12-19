import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle, Tag, Settings } from 'lucide-react';
import { getProductoPorId, cambiarDisponibilidadProducto } from '../services/api';

const formatoCOP = (valor) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(valor || 0));

export default function ProductoDetalle() {
  const { id } = useParams();
  const [producto, setProducto] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [actualizando, setActualizando] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await getProductoPorId(id);
        setProducto(res.data.datos);
      } catch (err) {
        setError(err.response?.data?.mensaje || 'No se encontró el producto solicitado.');
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, [id]);

  const alternarDisponibilidad = async () => {
    if (!producto) return;
    setActualizando(true);
    try {
      const nuevoEstado = !Boolean(producto.disponible);
      await cambiarDisponibilidadProducto(producto.id_producto, nuevoEstado);
      setProducto({ ...producto, disponible: nuevoEstado });
    } catch (err) {
      alert(err.response?.data?.mensaje || 'No se pudo actualizar la disponibilidad.');
    } finally {
      setActualizando(false);
    }
  };

  if (cargando) {
    return <p className="py-12 text-center text-sm text-stone-500">Cargando detalle del producto...</p>;
  }

  if (error || !producto) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="font-semibold text-rose-800">{error || 'Producto no encontrado'}</p>
        <Link
          to="/carta"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a la Carta
        </Link>
      </div>
    );
  }

  const disponible = Boolean(producto.disponible);

  return (
    <div className="space-y-6">
      <Link
        to="/carta"
        className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 hover:text-amber-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a la Carta Digital
      </Link>

      <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm md:grid md:grid-cols-2">
        <div className="h-72 bg-stone-200 md:h-auto">
          <img
            src={
              producto.imagen_url ||
              'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600'
            }
            alt={producto.nombre}
            onError={(e) => {
              e.currentTarget.src =
                'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600';
            }}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                <Tag className="h-3.5 w-3.5" />
                {producto.categoria_nombre}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                  disponible
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-stone-200 text-stone-700'
                }`}
              >
                {disponible ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Disponible
                  </>
                ) : (
                  <>
                    <XCircle className="h-3.5 w-3.5" /> Agotado
                  </>
                )}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold text-stone-900 sm:text-3xl">
              {producto.nombre}
            </h1>

            <p className="mt-3 text-3xl font-extrabold text-amber-700">
              {formatoCOP(producto.precio)}
            </p>

            <p className="mt-4 text-sm leading-relaxed text-stone-600">
              {producto.descripcion || 'Preparación artesanal elaborada en Mirador y Café Mi Raquelita.'}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-stone-100 pt-6">
            <button
              type="button"
              onClick={alternarDisponibilidad}
              disabled={actualizando}
              className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
            >
              {actualizando
                ? 'Actualizando...'
                : disponible
                  ? 'Marcar como Agotado'
                  : 'Marcar como Disponible'}
            </button>
            <Link
              to="/admin-carta"
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
            >
              <Settings className="h-4 w-4" />
              Ir a Gestionar Carta
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}