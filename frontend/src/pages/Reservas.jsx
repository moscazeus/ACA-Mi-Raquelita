import { useEffect, useState } from 'react';
import {
  CalendarDays,
  Clock,
  Users,
  MapPin,
  Plus,
  Save,
  Pencil,
  X,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MessageCircle,
  Calendar,
} from 'lucide-react';
import {
  getZonas,
  getReservas,
  crearReserva,
  actualizarReserva,
  cambiarEstadoReserva,
  eliminarReserva,
} from '../services/api';

const badgeEstado = {
  Confirmada: 'bg-emerald-100 text-emerald-800',
  Pendiente: 'bg-amber-100 text-amber-800',
  Cancelada: 'bg-rose-100 text-rose-800',
};

const formInicial = {
  id_zona: '',
  nombre_cliente: '',
  telefono: '',
  correo: '',
  fecha_reserva: '',
  hora_reserva: '16:00',
  numero_personas: '2',
  observaciones: '',
  estado: 'Pendiente',
};

const obtenerFechaHoyLocal = () => {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
};

const normalizarFecha = (fecha) => (fecha ? String(fecha).slice(0, 10) : '');
const normalizarHora = (hora) => (hora ? String(hora).slice(0, 5) : '16:00');

const construirEnlaceWhatsApp = (reserva) => {
  const digitos = String(reserva.telefono || '').replace(/\D/g, '');
  if (!digitos) return null;
  const telefonoCO =
    digitos.startsWith('57') && digitos.length > 10 ? digitos : `57${digitos}`;
  const fecha = normalizarFecha(reserva.fecha_reserva);
  const hora = normalizarHora(reserva.hora_reserva);

  const mensaje =
    `Hola ${reserva.nombre_cliente}, te saludamos de *Mirador y Café Mi Raquelita* ☕🌄. ` +
    `Te confirmamos los detalles de tu reserva:\n` +
    `• Zona: ${reserva.zona_nombre}\n` +
    `• Fecha: ${fecha}\n` +
    `• Hora: ${hora}\n` +
    `• Personas: ${reserva.numero_personas}\n` +
    `• Estado: ${reserva.estado}\n\n` +
    `Si necesitas algún cambio escríbenos a nuestro WhatsApp Business (350 221 1814). ¡Te esperamos!`;

  return `https://wa.me/${telefonoCO}?text=${encodeURIComponent(mensaje)}`;
};

export default function Reservas() {
  const [zonas, setZonas] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroFecha, setFiltroFecha] = useState('');
  const [form, setForm] = useState(formInicial);
  const [editandoId, setEditandoId] = useState(null);
  const [errores, setErrores] = useState({});
  const [alerta, setAlerta] = useState({ tipo: '', texto: '' });

  const mostrarAlerta = (tipo, texto) => {
    setAlerta({ tipo, texto });
    setTimeout(() => setAlerta({ tipo: '', texto: '' }), 4500);
  };

  const cargarDatos = async (estadoFiltro = filtroEstado) => {
    try {
      const params = estadoFiltro ? { estado: estadoFiltro } : {};
      const [resZonas, resReservas] = await Promise.all([getZonas(), getReservas(params)]);
      setZonas(resZonas.data.datos);
      setReservas(resReservas.data.datos);
    } catch (err) {
      mostrarAlerta('error', 'Error al cargar zonas y reservas desde el servidor.');
    }
  };

  useEffect(() => {
    cargarDatos(filtroEstado);
  }, [filtroEstado]);

  const zonaSeleccionada = zonas.find((z) => String(z.id_zona) === String(form.id_zona));

  const reservasFiltradas = filtroFecha
    ? reservas.filter((r) => normalizarFecha(r.fecha_reserva) === filtroFecha)
    : reservas;

  const validarFormulario = () => {
    const errs = {};
    if (!form.id_zona) errs.id_zona = 'Selecciona una zona del mirador.';
    if (!form.nombre_cliente.trim() || form.nombre_cliente.trim().length < 3) {
      errs.nombre_cliente = 'Ingresa el nombre completo del cliente.';
    }
    if (!form.telefono.trim() || form.telefono.trim().length < 7) {
      errs.telefono = 'Ingresa un teléfono de contacto válido.';
    }
    if (!form.fecha_reserva) errs.fecha_reserva = 'Selecciona la fecha de la reserva.';
    if (!form.hora_reserva) errs.hora_reserva = 'Selecciona la hora.';

    const personas = Number(form.numero_personas);
    if (!personas || personas <= 0) {
      errs.numero_personas = 'Debe ser al menos 1 persona.';
    } else if (zonaSeleccionada && personas > zonaSeleccionada.capacidad_maxima) {
      errs.numero_personas = `Supera la capacidad máxima de ${zonaSeleccionada.nombre} (${zonaSeleccionada.capacidad_maxima} personas).`;
    }

    setErrores(errs);
    return Object.keys(errs).length === 0;
  };

  const manejarGuardarReserva = async (e) => {
    e.preventDefault();
    if (!validarFormulario()) return;

    const payload = {
      id_zona: Number(form.id_zona),
      nombre_cliente: form.nombre_cliente.trim(),
      telefono: form.telefono.trim(),
      correo: form.correo.trim(),
      fecha_reserva: form.fecha_reserva,
      hora_reserva: form.hora_reserva,
      numero_personas: Number(form.numero_personas),
      observaciones: form.observaciones.trim(),
      estado: form.estado || 'Pendiente',
    };

    try {
      if (editandoId) {
        await actualizarReserva(editandoId, payload);
        mostrarAlerta('exito', `Reserva #${editandoId} actualizada correctamente.`);
      } else {
        await crearReserva(payload);
        mostrarAlerta('exito', 'Reserva registrada correctamente en el sistema.');
      }
      setForm(formInicial);
      setEditandoId(null);
      setErrores({});
      cargarDatos(filtroEstado);
    } catch (err) {
      mostrarAlerta('error', err.response?.data?.mensaje || 'No se pudo guardar la reserva.');
    }
  };

  const seleccionarParaEditar = (r) => {
    setEditandoId(r.id_reserva);
    setForm({
      id_zona: String(r.id_zona),
      nombre_cliente: r.nombre_cliente || '',
      telefono: r.telefono || '',
      correo: r.correo || '',
      fecha_reserva: normalizarFecha(r.fecha_reserva),
      hora_reserva: normalizarHora(r.hora_reserva),
      numero_personas: String(r.numero_personas),
      observaciones: r.observaciones || '',
      estado: r.estado || 'Pendiente',
    });
    setErrores({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setForm(formInicial);
    setErrores({});
  };

  const manejarCambioEstado = async (id, nuevoEstado) => {
    try {
      await cambiarEstadoReserva(id, nuevoEstado);
      mostrarAlerta('exito', `Reserva actualizada a estado: ${nuevoEstado}.`);
      cargarDatos(filtroEstado);
    } catch (err) {
      mostrarAlerta('error', err.response?.data?.mensaje || 'Error al actualizar el estado.');
    }
  };

  const manejarEliminar = async (id, cliente) => {
    if (!window.confirm(`¿Eliminar la reserva de ${cliente}?`)) return;
    try {
      await eliminarReserva(id);
      if (editandoId === id) cancelarEdicion();
      mostrarAlerta('exito', 'Reserva eliminada correctamente.');
      cargarDatos(filtroEstado);
    } catch (err) {
      mostrarAlerta('error', err.response?.data?.mensaje || 'Error al eliminar la reserva.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
          Reservas y Zonas del Mirador
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Registra y edita visitas con validación de aforo, filtra por fecha y confirma en un clic por WhatsApp.
        </p>
      </div>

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

      {/* Tarjetas de Zonas disponibles */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {zonas.map((z) => (
          <div
            key={z.id_zona}
            className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold text-stone-900">
                <MapPin className="h-4 w-4 text-amber-600" />
                {z.nombre}
              </h2>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                Máx. {z.capacidad_maxima} pers.
              </span>
            </div>
            <p className="mt-2 text-xs text-stone-500">{z.descripcion}</p>
            <p className="mt-3 text-xs font-medium text-stone-700">
              Reservas registradas: <strong>{z.total_reservas}</strong>
            </p>
          </div>
        ))}
      </div>

      {/* Formulario de Nueva / Editar Reserva */}
      <form
        onSubmit={manejarGuardarReserva}
        noValidate
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-stone-900">
            <CalendarDays className="h-5 w-5 text-amber-600" />
            {editandoId ? `Editar Reserva #${editandoId}` : 'Registrar Nueva Reserva'}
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">Zona *</label>
            <select
              value={form.id_zona}
              onChange={(e) => setForm({ ...form, id_zona: e.target.value })}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600"
            >
              <option value="">Selecciona zona...</option>
              {zonas.map((z) => (
                <option key={z.id_zona} value={z.id_zona}>
                  {z.nombre} (Máx. {z.capacidad_maxima})
                </option>
              ))}
            </select>
            {errores.id_zona && <p className="mt-1 text-xs text-rose-600">{errores.id_zona}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Nombre del cliente *
            </label>
            <input
              type="text"
              value={form.nombre_cliente}
              onChange={(e) => setForm({ ...form, nombre_cliente: e.target.value })}
              placeholder="Ej. Andrea López"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
            {errores.nombre_cliente && (
              <p className="mt-1 text-xs text-rose-600">{errores.nombre_cliente}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">Teléfono *</label>
            <input
              type="tel"
              value={form.telefono}
              onChange={(e) => setForm({ ...form, telefono: e.target.value })}
              placeholder="310 000 0000"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
            {errores.telefono && <p className="mt-1 text-xs text-rose-600">{errores.telefono}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Correo (opcional)
            </label>
            <input
              type="email"
              value={form.correo}
              onChange={(e) => setForm({ ...form, correo: e.target.value })}
              placeholder="cliente@correo.com"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">Fecha *</label>
            <input
              type="date"
              value={form.fecha_reserva}
              onChange={(e) => setForm({ ...form, fecha_reserva: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
            {errores.fecha_reserva && (
              <p className="mt-1 text-xs text-rose-600">{errores.fecha_reserva}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">Hora *</label>
            <input
              type="time"
              value={form.hora_reserva}
              onChange={(e) => setForm({ ...form, hora_reserva: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
            {errores.hora_reserva && (
              <p className="mt-1 text-xs text-rose-600">{errores.hora_reserva}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Número de personas *
            </label>
            <input
              type="number"
              min="1"
              value={form.numero_personas}
              onChange={(e) => setForm({ ...form, numero_personas: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
            {errores.numero_personas && (
              <p className="mt-1 text-xs text-rose-600">{errores.numero_personas}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Observaciones
            </label>
            <input
              type="text"
              value={form.observaciones}
              onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
              placeholder="Ej. Mesa vista atardecer"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700"
          >
            {editandoId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editandoId ? 'Guardar Cambios' : 'Guardar Reserva'}
          </button>
          {editandoId && (
            <button
              type="button"
              onClick={cancelarEdicion}
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-600 transition hover:bg-stone-100"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      {/* Tabla de Reservas con Filtro por Fecha y Estado */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <h2 className="text-lg font-bold text-stone-900">
            Agenda de Reservas ({reservasFiltradas.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filtro por fecha + botón Hoy */}
            <div className="flex items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-2.5 py-1">
              <Calendar className="h-3.5 w-3.5 text-amber-600" />
              <input
                type="date"
                value={filtroFecha}
                onChange={(e) => setFiltroFecha(e.target.value)}
                aria-label="Filtrar por fecha"
                className="bg-transparent text-xs font-medium text-stone-700 outline-none"
              />
              {filtroFecha && (
                <button
                  type="button"
                  onClick={() => setFiltroFecha('')}
                  title="Quitar filtro de fecha"
                  className="text-stone-400 hover:text-stone-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFiltroFecha(obtenerFechaHoyLocal())}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                filtroFecha === obtenerFechaHoyLocal()
                  ? 'bg-amber-600 text-white'
                  : 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              Hoy
            </button>

            <span className="hidden h-4 w-px bg-stone-200 sm:inline-block" />

            {/* Filtro por estado */}
            {['', 'Pendiente', 'Confirmada', 'Cancelada'].map((est) => (
              <button
                key={est || 'Todas'}
                type="button"
                onClick={() => setFiltroEstado(est)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  filtroEstado === est
                    ? 'bg-stone-900 text-white'
                    : 'border border-stone-300 bg-white text-stone-600 hover:bg-stone-100'
                }`}
              >
                {est || 'Todas'}
              </button>
            ))}
          </div>
        </div>

        {reservasFiltradas.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-500">
            No hay reservas para los filtros seleccionados.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                  <th className="py-3 pr-4">Cliente</th>
                  <th className="py-3 pr-4">Zona</th>
                  <th className="py-3 pr-4">Fecha y Hora</th>
                  <th className="py-3 pr-4">Pers.</th>
                  <th className="py-3 pr-4">Estado</th>
                  <th className="py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {reservasFiltradas.map((r) => {
                  const urlWhatsApp = construirEnlaceWhatsApp(r);
                  return (
                    <tr key={r.id_reserva} className="hover:bg-stone-50">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-stone-900">{r.nombre_cliente}</p>
                        <p className="text-xs text-stone-500">{r.telefono}</p>
                      </td>
                      <td className="py-3 pr-4 text-stone-700">{r.zona_nombre}</td>
                      <td className="py-3 pr-4 text-stone-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                          {normalizarFecha(r.fecha_reserva)} · {normalizarHora(r.hora_reserva)}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-stone-700">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-stone-400" />
                          {r.numero_personas}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            badgeEstado[r.estado] || 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          {r.estado}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {urlWhatsApp && (
                            <a
                              href={urlWhatsApp}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Enviar confirmación por WhatsApp"
                              className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => seleccionarParaEditar(r)}
                            title="Editar reserva"
                            className="rounded-lg p-1.5 text-stone-500 hover:bg-amber-50 hover:text-amber-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {r.estado !== 'Confirmada' && (
                            <button
                              type="button"
                              onClick={() => manejarCambioEstado(r.id_reserva, 'Confirmada')}
                              title="Confirmar reserva"
                              className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          )}
                          {r.estado !== 'Cancelada' && (
                            <button
                              type="button"
                              onClick={() => manejarCambioEstado(r.id_reserva, 'Cancelada')}
                              title="Cancelar reserva"
                              className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => manejarEliminar(r.id_reserva, r.nombre_cliente)}
                            title="Eliminar reserva"
                            className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}