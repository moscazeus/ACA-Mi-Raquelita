import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Coffee, Eye } from 'lucide-react';
import { getCategorias, getProductos } from '../services/api';

const formatoCOP = (valor) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(valor || 0));

export default function Carta() {
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos] = useState([]);
  const [categoriaActiva, setCategoriaActiva] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    getCategorias()
      .then((res) => setCategorias(res.data.datos))
      .catch((err) => console.error('Error cargando categorías:', err));
  }, []);

  useEffect(() => {
    const cargarProductos = async () => {
      setCargando(true);
      try {
        const params = {};
        if (categoriaActiva) params.id_categoria = categoriaActiva;
        if (busqueda.trim()) params.buscar = busqueda.trim();
        const res = await getProductos(params);
        setProductos(res.data.datos);
      } catch (err) {
        console.error('Error cargando productos:', err);
      } finally {
        setCargando(false);
      }
    };

    const timer = setTimeout(cargarProductos, 200);
    return () => clearTimeout(timer);
  }, [categoriaActiva, busqueda]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
            Carta Digital Interactiva
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Explora nuestros cafés de especialidad, métodos filtrados, platos y postres.
          </p>
        </div>

        {/* Buscador */}
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar café, torta, V60..."
            className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-9 pr-4 text-sm text-stone-800 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
          />
        </div>
      </div>

      {/* Filtros por categoría */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoriaActiva('')}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
            categoriaActiva === ''
              ? 'bg-amber-600 text-white shadow-sm'
              : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
          }`}
        >
          Todas
        </button>
        {categorias.map((cat) => (
          <button
            key={cat.id_categoria}
            type="button"
            onClick={() => setCategoriaActiva(String(cat.id_categoria))}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              categoriaActiva === String(cat.id_categoria)
                ? 'bg-amber-600 text-white shadow-sm'
                : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
            }`}
          >
            {cat.nombre}
          </button>
        ))}
      </div>

      {/* Cuadrícula de productos */}
      {cargando ? (
        <p className="py-12 text-center text-sm text-stone-500">Cargando carta...</p>
      ) : productos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white py-12 text-center">
          <Coffee className="mx-auto h-10 w-10 text-stone-300" />
          <p className="mt-2 font-medium text-stone-700">No se encontraron productos</p>
          <p className="text-xs text-stone-500">Prueba con otro filtro o palabra de búsqueda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {productos.map((prod) => (
            <article
              key={prod.id_producto}
              className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-48 w-full bg-stone-200">
                <img
                  src={
                    prod.imagen_url ||
                    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600'
                  }
                  alt={prod.nombre}
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600';
                  }}
                  className="h-full w-full object-cover"
                />
                <span
                  className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold shadow ${
                    Boolean(prod.disponible)
                      ? 'bg-emerald-600 text-white'
                      : 'bg-stone-800 text-stone-200'
                  }`}
                >
                  {Boolean(prod.disponible) ? 'Disponible' : 'Agotado'}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <span className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  {prod.categoria_nombre}
                </span>
                <h2 className="mt-1 text-lg font-bold text-stone-900">{prod.nombre}</h2>
                <p className="mt-2 flex-1 text-sm text-stone-600 line-clamp-2">
                  {prod.descripcion || 'Preparación artesanal de la casa.'}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-4">
                  <span className="text-xl font-extrabold text-stone-900">
                    {formatoCOP(prod.precio)}
                  </span>
                  <Link
                    to={`/producto/${prod.id_producto}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-amber-600 hover:text-white"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Ver detalle
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}