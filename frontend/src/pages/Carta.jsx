import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Coffee,
  Eye,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  X,
  MessageCircle,
} from 'lucide-react';
import { getCategorias, getProductos } from '../services/api';

const IMAGEN_DEFECTO =
  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600';

const WHATSAPP_NUMERO = '573502211814';
const STORAGE_KEY_CARRITO = 'mi_raquelita_carrito';

const formatoCOP = (valor) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(valor || 0));

const cargarCarritoGuardado = () => {
  try {
    const guardado = localStorage.getItem(STORAGE_KEY_CARRITO);
    return guardado ? JSON.parse(guardado) : [];
  } catch {
    return [];
  }
};

export default function Carta() {
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos] = useState([]);
  const [categoriaActiva, setCategoriaActiva] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  // Estado del carrito de pedido rápido
  const [carrito, setCarrito] = useState(cargarCarritoGuardado);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [datosCliente, setDatosCliente] = useState({
    nombre: '',
    mesa: '',
    notas: '',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CARRITO, JSON.stringify(carrito));
    } catch {
      // Ignorar si el navegador restringe almacenamiento local
    }
  }, [carrito]);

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

  const agregarAlCarrito = (prod) => {
    setCarrito((prev) => {
      const existe = prev.find((item) => item.id_producto === prod.id_producto);
      if (existe) {
        return prev.map((item) =>
          item.id_producto === prod.id_producto
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          id_producto: prod.id_producto,
          nombre: prod.nombre,
          precio: Number(prod.precio),
          imagen_url: prod.imagen_url,
          cantidad: 1,
        },
      ];
    });
  };

  const cambiarCantidad = (idProducto, delta) => {
    setCarrito((prev) =>
      prev
        .map((item) =>
          item.id_producto === idProducto
            ? { ...item, cantidad: item.cantidad + delta }
            : item
        )
        .filter((item) => item.cantidad > 0)
    );
  };

  const eliminarDelCarrito = (idProducto) => {
    setCarrito((prev) => prev.filter((item) => item.id_producto !== idProducto));
  };

  const vaciarCarrito = () => {
    setCarrito([]);
  };

  const cantidadEnCarrito = (idProducto) => {
    const encontrado = carrito.find((item) => item.id_producto === idProducto);
    return encontrado ? encontrado.cantidad : 0;
  };

  const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  const totalPedido = carrito.reduce(
    (acc, item) => acc + Number(item.precio) * item.cantidad,
    0
  );

  const construirUrlWhatsAppPedido = () => {
    const lineas = [
      'Hola *Mirador y Café Mi Raquelita* ☕🌄, quiero realizar el siguiente pedido:',
      '',
    ];

    carrito.forEach((item) => {
      const subtotal = Number(item.precio) * item.cantidad;
      lineas.push(`• ${item.cantidad}x ${item.nombre} — ${formatoCOP(subtotal)}`);
    });

    lineas.push('');
    lineas.push(`*Total estimado:* ${formatoCOP(totalPedido)}`);

    if (datosCliente.nombre.trim()) {
      lineas.push(`*Cliente:* ${datosCliente.nombre.trim()}`);
    }
    if (datosCliente.mesa.trim()) {
      lineas.push(`*Mesa / Zona:* ${datosCliente.mesa.trim()}`);
    }
    if (datosCliente.notas.trim()) {
      lineas.push(`*Notas:* ${datosCliente.notas.trim()}`);
    }

    return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(lineas.join('\n'))}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
            Carta Digital Interactiva
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Explora nuestros cafés de especialidad, métodos filtrados, platos y postres. Arma tu pedido y envíalo por WhatsApp.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Buscador */}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar café, torta, V60..."
              className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-9 pr-4 text-sm text-stone-800 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
            />
          </div>

          {/* Botón de acceso al carrito */}
          <button
            type="button"
            onClick={() => setCarritoAbierto(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Mi Pedido</span>
            {totalItems > 0 && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-stone-950">
                {totalItems} · {formatoCOP(totalPedido)}
              </span>
            )}
          </button>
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
          {productos.map((prod) => {
            const disponible = Boolean(prod.disponible);
            const cant = cantidadEnCarrito(prod.id_producto);

            return (
              <article
                key={prod.id_producto}
                className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative h-48 w-full bg-stone-200">
                  <img
                    src={prod.imagen_url || IMAGEN_DEFECTO}
                    alt={prod.nombre}
                    onError={(e) => {
                      e.currentTarget.src = IMAGEN_DEFECTO;
                    }}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold shadow ${
                      disponible
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-800 text-stone-200'
                    }`}
                  >
                    {disponible ? 'Disponible' : 'Agotado'}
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

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4">
                    <span className="text-xl font-extrabold text-stone-900">
                      {formatoCOP(prod.precio)}
                    </span>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/producto/${prod.id_producto}`}
                        title="Ver detalle"
                        className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-200"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detalle
                      </Link>

                      {disponible ? (
                        cant > 0 ? (
                          <div className="inline-flex items-center gap-1 rounded-lg bg-amber-600 p-1 text-white">
                            <button
                              type="button"
                              onClick={() => cambiarCantidad(prod.id_producto, -1)}
                              aria-label="Restar unidad"
                              className="rounded p-1 hover:bg-amber-700"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-5 text-center text-xs font-bold">
                              {cant}
                            </span>
                            <button
                              type="button"
                              onClick={() => agregarAlCarrito(prod)}
                              aria-label="Sumar unidad"
                              className="rounded p-1 hover:bg-amber-700"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => agregarAlCarrito(prod)}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Agregar
                          </button>
                        )
                      ) : (
                        <span className="rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-400">
                          Agotado
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Botón flotante del carrito (esquina inferior izquierda para no chocar con WhatsApp) */}
      {totalItems > 0 && !carritoAbierto && (
        <button
          type="button"
          onClick={() => setCarritoAbierto(true)}
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-full bg-amber-600 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:scale-105 hover:bg-amber-700"
        >
          <ShoppingBag className="h-5 w-5" />
          <span>
            Ver pedido ({totalItems}) · {formatoCOP(totalPedido)}
          </span>
        </button>
      )}

      {/* Panel lateral deslizable del Carrito */}
      {carritoAbierto && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-stone-900">
                <ShoppingBag className="h-5 w-5 text-amber-600" />
                Tu Pedido ({totalItems})
              </h2>
              <button
                type="button"
                onClick={() => setCarritoAbierto(false)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                aria-label="Cerrar pedido"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {carrito.length === 0 ? (
                <div className="py-12 text-center">
                  <ShoppingBag className="mx-auto h-10 w-10 text-stone-300" />
                  <p className="mt-3 text-sm font-semibold text-stone-700">
                    Tu pedido está vacío
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Presiona "+ Agregar" en los cafés o platos que desees pedir.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <ul className="divide-y divide-stone-100">
                    {carrito.map((item) => (
                      <li key={item.id_producto} className="flex items-center gap-3 py-3">
                        <img
                          src={item.imagen_url || IMAGEN_DEFECTO}
                          alt={item.nombre}
                          onError={(e) => {
                            e.currentTarget.src = IMAGEN_DEFECTO;
                          }}
                          className="h-12 w-12 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-stone-900">
                            {item.nombre}
                          </p>
                          <p className="text-xs text-stone-500">
                            {formatoCOP(item.precio)} c/u
                          </p>
                          <p className="text-xs font-semibold text-amber-700">
                            Subtotal: {formatoCOP(item.precio * item.cantidad)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => cambiarCantidad(item.id_producto, -1)}
                            className="rounded-lg border border-stone-200 p-1 text-stone-600 hover:bg-stone-100"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold text-stone-900">
                            {item.cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={() => cambiarCantidad(item.id_producto, 1)}
                            className="rounded-lg border border-stone-200 p-1 text-stone-600 hover:bg-stone-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => eliminarDelCarrito(item.id_producto)}
                            title="Quitar producto"
                            className="ml-1 rounded-lg p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Datos opcionales del cliente */}
                  <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-stone-600">
                      Datos para tu pedido (opcional)
                    </p>
                    <input
                      type="text"
                      value={datosCliente.nombre}
                      onChange={(e) =>
                        setDatosCliente({ ...datosCliente, nombre: e.target.value })
                      }
                      placeholder="Tu nombre"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs outline-none focus:border-amber-600"
                    />
                    <input
                      type="text"
                      value={datosCliente.mesa}
                      onChange={(e) =>
                        setDatosCliente({ ...datosCliente, mesa: e.target.value })
                      }
                      placeholder="Mesa o zona (ej. Mirador Principal, Mesa 4)"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs outline-none focus:border-amber-600"
                    />
                    <textarea
                      rows="2"
                      value={datosCliente.notas}
                      onChange={(e) =>
                        setDatosCliente({ ...datosCliente, notas: e.target.value })
                      }
                      placeholder="Notas especiales (ej. leche deslactosada, sin azúcar...)"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs outline-none focus:border-amber-600"
                    />
                  </div>
                </div>
              )}
            </div>

            {carrito.length > 0 && (
              <div className="space-y-3 border-t border-stone-200 bg-stone-50 p-5">
                <div className="flex items-center justify-between text-base font-extrabold text-stone-900">
                  <span>Total estimado</span>
                  <span className="text-amber-700">{formatoCOP(totalPedido)}</span>
                </div>

                <a
                  href={construirUrlWhatsAppPedido()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-5 w-5" />
                  Enviar pedido por WhatsApp
                </a>

                <button
                  type="button"
                  onClick={vaciarCarrito}
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-600 transition hover:bg-stone-100"
                >
                  Vaciar pedido
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}