import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Tag,
  Coffee,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import {
  getCategorias,
  crearCategoria,
  eliminarCategoria,
  getProductos,
  crearProducto,
  actualizarProducto,
  cambiarDisponibilidadProducto,
  eliminarProducto,
} from '../services/api';

const IMAGEN_DEFECTO =
  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600';

const formatoCOP = (valor) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(valor || 0));

const formInicialProducto = {
  id_categoria: '',
  nombre: '',
  descripcion: '',
  precio: '',
  imagen_url: '',
  disponible: true,
};

export default function AdminCarta() {
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos] = useState([]);
  const [formProd, setFormProd] = useState(formInicialProducto);
  const [editandoId, setEditandoId] = useState(null);
  const [nuevaCat, setNuevaCat] = useState({ nombre: '', descripcion: '' });
  const [alerta, setAlerta] = useState({ tipo: '', texto: '' });
  const [erroresForm, setErroresForm] = useState({});
  const [errorPreview, setErrorPreview] = useState(false);

  const mostrarAlerta = (tipo, texto) => {
    setAlerta({ tipo, texto });
    setTimeout(() => setAlerta({ tipo: '', texto: '' }), 4000);
  };

  const cargarTodo = async () => {
    try {
      const [resCat, resProd] = await Promise.all([getCategorias(), getProductos()]);
      setCategorias(resCat.data.datos);
      setProductos(resProd.data.datos);
    } catch (err) {
      mostrarAlerta('error', 'No se pudieron cargar los datos de la carta.');
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  const validarProducto = () => {
    const errs = {};
    if (!formProd.id_categoria) errs.id_categoria = 'Selecciona una categoría.';
    if (!formProd.nombre.trim() || formProd.nombre.trim().length < 3) {
      errs.nombre = 'El nombre debe tener al menos 3 caracteres.';
    }
    if (!formProd.precio || isNaN(Number(formProd.precio)) || Number(formProd.precio) <= 0) {
      errs.precio = 'Ingresa un precio válido mayor a 0.';
    }
    setErroresForm(errs);
    return Object.keys(errs).length === 0;
  };

  const manejarGuardarProducto = async (e) => {
    e.preventDefault();
    if (!validarProducto()) return;

    const payload = {
      id_categoria: Number(formProd.id_categoria),
      nombre: formProd.nombre.trim(),
      descripcion: formProd.descripcion.trim(),
      precio: Number(formProd.precio),
      imagen_url: formProd.imagen_url.trim(),
      disponible: Boolean(formProd.disponible),
    };

    try {
      if (editandoId) {
        await actualizarProducto(editandoId, payload);
        mostrarAlerta('exito', 'Producto actualizado correctamente.');
      } else {
        await crearProducto(payload);
        mostrarAlerta('exito', 'Producto creado correctamente en la base de datos.');
      }
      setFormProd(formInicialProducto);
      setEditandoId(null);
      setErroresForm({});
      setErrorPreview(false);
      cargarTodo();
    } catch (err) {
      mostrarAlerta('error', err.response?.data?.mensaje || 'Error al guardar el producto.');
    }
  };

  const seleccionarParaEditar = (prod) => {
    setEditandoId(prod.id_producto);
    setFormProd({
      id_categoria: String(prod.id_categoria),
      nombre: prod.nombre,
      descripcion: prod.descripcion || '',
      precio: String(prod.precio),
      imagen_url: prod.imagen_url || '',
      disponible: Boolean(prod.disponible),
    });
    setErroresForm({});
    setErrorPreview(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setFormProd(formInicialProducto);
    setErroresForm({});
    setErrorPreview(false);
  };

  const manejarEliminarProducto = async (id, nombre) => {
    if (!window.confirm(`¿Seguro que deseas eliminar "${nombre}" de la carta?`)) return;
    try {
      await eliminarProducto(id);
      if (editandoId === id) cancelarEdicion();
      mostrarAlerta('exito', 'Producto eliminado correctamente.');
      cargarTodo();
    } catch (err) {
      mostrarAlerta('error', err.response?.data?.mensaje || 'Error al eliminar el producto.');
    }
  };

  const manejarToggleDisponibilidad = async (prod) => {
    try {
      await cambiarDisponibilidadProducto(prod.id_producto, !Boolean(prod.disponible));
      cargarTodo();
    } catch (err) {
      mostrarAlerta('error', 'Error al cambiar disponibilidad.');
    }
  };

  const manejarCrearCategoria = async (e) => {
    e.preventDefault();
    if (!nuevaCat.nombre.trim()) {
      mostrarAlerta('error', 'Escribe el nombre de la nueva categoría.');
      return;
    }
    try {
      await crearCategoria(nuevaCat);
      setNuevaCat({ nombre: '', descripcion: '' });
      mostrarAlerta('exito', 'Categoría creada correctamente.');
      cargarTodo();
    } catch (err) {
      mostrarAlerta('error', err.response?.data?.mensaje || 'No se pudo crear la categoría.');
    }
  };

  const manejarEliminarCategoria = async (id, nombre) => {
    if (!window.confirm(`¿Deseas eliminar la categoría "${nombre}"?`)) return;
    try {
      await eliminarCategoria(id);
      mostrarAlerta('exito', 'Categoría eliminada correctamente.');
      cargarTodo();
    } catch (err) {
      mostrarAlerta('error', err.response?.data?.mensaje || 'No se pudo eliminar la categoría.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
          Gestión de Carta y Categorías
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Crea, edita o elimina productos y categorías conectados en vivo con MySQL.
        </p>
      </div>

      {/* Mensaje de confirmación o error */}
      {alerta.texto && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            alerta.tipo === 'exito'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {alerta.tipo === 'exito' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{alerta.texto}</span>
        </div>
      )}

      {/* Formularios superiores */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Formulario de Producto (2 columnas) */}
        <form
          onSubmit={manejarGuardarProducto}
          noValidate
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-2"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-stone-900">
              <Coffee className="h-5 w-5 text-amber-600" />
              {editandoId ? `Editar Producto #${editandoId}` : 'Nuevo Producto'}
            </h2>
            {editandoId && (
              <button
                type="button"
                onClick={cancelarEdicion}
                className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-800"
              >
                <X className="h-4 w-4" /> Cancelar edición
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Nombre del producto *
              </label>
              <input
                type="text"
                value={formProd.nombre}
                onChange={(e) => setFormProd({ ...formProd, nombre: e.target.value })}
                placeholder="Ej. Café Latte de Origen"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
              />
              {erroresForm.nombre && (
                <p className="mt-1 text-xs text-rose-600">{erroresForm.nombre}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Categoría *
              </label>
              <select
                value={formProd.id_categoria}
                onChange={(e) => setFormProd({ ...formProd, id_categoria: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600"
              >
                <option value="">Selecciona una categoría...</option>
                {categorias.map((c) => (
                  <option key={c.id_categoria} value={c.id_categoria}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              {erroresForm.id_categoria && (
                <p className="mt-1 text-xs text-rose-600">{erroresForm.id_categoria}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Precio (COP) *
              </label>
              <input
                type="number"
                min="100"
                step="100"
                value={formProd.precio}
                onChange={(e) => setFormProd({ ...formProd, precio: e.target.value })}
                placeholder="Ej. 12000"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
              />
              {erroresForm.precio && (
                <p className="mt-1 text-xs text-rose-600">{erroresForm.precio}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Imagen (URL o ruta local en /imagenes/)
              </label>
              <input
                type="text"
                value={formProd.imagen_url}
                onChange={(e) => {
                  setFormProd({ ...formProd, imagen_url: e.target.value });
                  setErrorPreview(false);
                }}
                placeholder="/imagenes/arepa-chocolo.jpg o https://..."
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
              />
            </div>

            {/* Vista previa en vivo de la imagen */}
            <div className="flex items-center gap-4 rounded-xl border border-stone-200 bg-stone-50 p-3 sm:col-span-2">
              <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-200">
                <img
                  src={
                    !errorPreview && formProd.imagen_url.trim()
                      ? formProd.imagen_url.trim()
                      : IMAGEN_DEFECTO
                  }
                  alt="Vista previa del producto"
                  onError={() => setErrorPreview(true)}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="text-xs text-stone-600">
                <p className="flex items-center gap-1.5 font-semibold text-stone-800">
                  <ImageIcon className="h-3.5 w-3.5 text-amber-600" />
                  Vista previa de la foto en la Carta
                </p>
                {errorPreview && formProd.imagen_url.trim() ? (
                  <p className="mt-1 text-rose-600">
                    No se pudo cargar esa ruta o URL. Verifica el nombre exacto del archivo en{' '}
                    <code>frontend/public/imagenes</code> o usa otro enlace.
                  </p>
                ) : (
                  <p className="mt-1 text-stone-500">
                    Para usar tus fotos propias con el logo de Mi Raquelita, guárdalas en{' '}
                    <code>public/imagenes</code> y escribe <code>/imagenes/tu-foto.jpg</code>.
                  </p>
                )}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Descripción
              </label>
              <textarea
                rows="2"
                value={formProd.descripcion}
                onChange={(e) => setFormProd({ ...formProd, descripcion: e.target.value })}
                placeholder="Notas de sabor, ingredientes o acompañamientos..."
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
              />
            </div>

            <div className="flex items-center gap-2 sm:col-span-2">
              <input
                id="chk-disponible"
                type="checkbox"
                checked={formProd.disponible}
                onChange={(e) => setFormProd({ ...formProd, disponible: e.target.checked })}
                className="h-4 w-4 accent-amber-600"
              />
              <label htmlFor="chk-disponible" className="text-sm text-stone-700">
                Producto disponible en la carta pública
              </label>
            </div>
          </div>

          <div className="mt-5 flex gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700"
            >
              {editandoId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {editandoId ? 'Guardar Cambios' : 'Agregar Producto'}
            </button>
          </div>
        </form>

        {/* Gestión rápida de Categorías (1 columna) */}
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-stone-900">
            <Tag className="h-5 w-5 text-amber-600" />
            Categorías ({categorias.length})
          </h2>

          <form onSubmit={manejarCrearCategoria} className="space-y-3">
            <input
              type="text"
              value={nuevaCat.nombre}
              onChange={(e) => setNuevaCat({ ...nuevaCat, nombre: e.target.value })}
              placeholder="Nueva categoría (ej. Bebidas Frías)"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
            <input
              type="text"
              value={nuevaCat.descripcion}
              onChange={(e) => setNuevaCat({ ...nuevaCat, descripcion: e.target.value })}
              placeholder="Descripción breve (opcional)"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800"
            >
              <Plus className="h-4 w-4" /> Crear Categoría
            </button>
          </form>

          <ul className="mt-5 divide-y divide-stone-100">
            {categorias.map((c) => (
              <li key={c.id_categoria} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-stone-800">{c.nombre}</p>
                  <p className="text-xs text-stone-500">{c.total_productos} productos</p>
                </div>
                <button
                  type="button"
                  onClick={() => manejarEliminarCategoria(c.id_categoria, c.nombre)}
                  title="Eliminar categoría"
                  className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Tabla de Productos con Miniatura */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-stone-900">
          Listado de Productos ({productos.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                <th className="py-3 pr-4">Producto</th>
                <th className="py-3 pr-4">Categoría</th>
                <th className="py-3 pr-4">Precio</th>
                <th className="py-3 pr-4">Estado</th>
                <th className="py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {productos.map((p) => (
                <tr key={p.id_producto} className="hover:bg-stone-50">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.imagen_url || IMAGEN_DEFECTO}
                        alt={p.nombre}
                        onError={(e) => {
                          e.currentTarget.src = IMAGEN_DEFECTO;
                        }}
                        className="h-10 w-10 shrink-0 rounded-lg object-cover"
                      />
                      <span className="font-semibold text-stone-900">{p.nombre}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-stone-600">{p.categoria_nombre}</td>
                  <td className="py-3 pr-4 font-semibold text-stone-800">{formatoCOP(p.precio)}</td>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => manejarToggleDisponibilidad(p)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
                        Boolean(p.disponible)
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                      }`}
                    >
                      {Boolean(p.disponible) ? 'Disponible' : 'Agotado'}
                    </button>
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => seleccionarParaEditar(p)}
                        className="rounded-lg p-1.5 text-stone-500 hover:bg-amber-50 hover:text-amber-700"
                        title="Editar"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => manejarEliminarProducto(p.id_producto, p.nombre)}
                        className="rounded-lg p-1.5 text-stone-500 hover:bg-rose-50 hover:text-rose-600"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}