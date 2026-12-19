import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  Lock,
} from 'lucide-react';
import {
  getZonas,
  getReservas,
  getDisponibilidadReservas,
  crearReserva,
  actualizarReserva,
  cambiarEstadoReserva,
  eliminarReserva,
} from '../services/api';
import { useAuth } from '../context/AuthContext';

const WHATSAPP_MIRADOR = '573502211814';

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

// Para que el ADMIN envíe confirmación al teléfono del cliente
const construirEnlaceWhatsAppCliente = (reserva) => {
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

// Para que el CLIENTE envíe su solicitud recién creada al WhatsApp del mirador
const construirEnlaceWhatsAppMirador = (reserva) => {
  const fecha = normalizarFecha(reserva.fecha_reserva);
  const hora = normalizarHora(reserva.hora_reserva);

  const mensaje =
    `Hola *Mirador y Café Mi Raquelita* ☕🌄, acabo de registrar mi reserva en la web:\n` +
    `• Nombre: ${reserva.nombre_cliente}\n` +
    `• Zona: ${reserva.zona_nombre}\n` +
    `• Fecha: ${fecha}\n` +
    `• Hora: ${hora}\n` +
    `• Personas: ${reserva.numero_personas}\n` +
    `Quedo atento(a) a la confirmación. ¡Gracias!`;

  return `https://wa.me/${WHATSAPP_MIRADOR}?text=${encodeURIComponent(mensaje)}`;
};

export default function Reservas() {
  const { esAdmin, cargandoAuth } = useAuth();

  const [zonas, setZonas] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [disponibilidad, setDisponibilidad] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroFecha, setFiltroFecha] = useState('');
  const [form, setForm] = useState(formInicial);
  const [editandoId, setEditandoId] = useState(null);
  const [reservaOriginal, setReservaOriginal] = useState(null);
  const [ultimaReservaCliente, setUltimaReservaCliente] = useState(null);
  const [errores, setErrores] = useState({});
  const [alerta, setAlerta] = useState({ tipo: '', texto: '' });

  const fechaConsultaAforo =
    form.fecha_reserva || filtroFecha || obtenerFechaHoyLocal();

  const mostrarAlerta = (tipo, texto) => {
    setAlerta({ tipo, texto });
    setTimeout(() => setAlerta({ tipo: '', texto: '' }), 4500);
  };

  const cargarZonas = async () => {
    try {
      const resZonas = await getZonas();
      setZonas(resZonas.data.datos || []);
    } catch (err) {
      mostrarAlerta('error', 'Error al cargar las zonas desde el servidor.');
    }
  };

  const cargarReservasAdmin = async (estadoFiltro = filtroEstado) => {
    if (!esAdmin) {
      setReservas([]);
      return;
    }
    try {
      const params = estadoFiltro ? { estado: estadoFiltro } : {};
      const resReservas = await getReservas(params);
      setReservas(resReservas.data.datos || []);
    } catch (err) {
      mostrarAlerta('error', 'Error al cargar la agenda de reservas.');
    }
  };

  const cargarDisponibilidad = async (fecha = fechaConsultaAforo) => {
    if (!fecha) return;
    try {
      const res = await getDisponibilidadReservas(fecha);
      setDisponibilidad(res.data.datos || []);
    } catch (err) {
      console.error('Error al consultar disponibilidad:', err);
    }
  };

  useEffect(() => {
    cargarZonas();
  }, []);

  useEffect(() => {
    if (cargandoAuth) return;
    if (esAdmin) {
      cargarReservasAdmin(filtroEstado);
    } else {
      setReservas([]);
      setEditandoId(null);
      setReservaOriginal(null);
    }
  }, [esAdmin, cargandoAuth, filtroEstado]);

  useEffect(() => {
    cargarDisponibilidad(fechaConsultaAforo);
  }, [fechaConsultaAforo]);

  const disponibilidadPorZona = disponibilidad.reduce((acc, item) => {
    acc[String(item.id_zona)] = item;
    return acc;
  }, {});

  const zonaSeleccionada = zonas.find(
    (z) => String(z.id_zona) === String(form.id_zona)
  );

  // Calcula cupos reales disponibles para el formulario (al editar, devuelve los cupos de la propia reserva si mantiene zona y fecha)
  const obtenerCuposDisponiblesParaForm = (idZona) => {
    const zona = zonas.find((z) => String(z.id_zona) === String(idZona));
    if (!zona) return null;

    const infoDisp = disponibilidadPorZona[String(idZona)];
    let libres = infoDisp
      ? Number(infoDisp.disponibles)
      : Number(zona.capacidad_maxima);

    if (
      editandoId &&
      reservaOriginal &&
      reservaOriginal.estado !== 'Cancelada' &&
      String(reservaOriginal.id_zona) === String(idZona) &&
      normalizarFecha(reservaOriginal.fecha_reserva) === fechaConsultaAforo
    ) {
      libres = Math.min(
        Number(zona.capacidad_maxima),
        libres + Number(reservaOriginal.numero_personas)
      );
    }

    return libres;
  };

  const cuposLibresZonaSeleccionada = form.id_zona
    ? obtenerCuposDisponiblesParaForm(form.id_zona)
    : null;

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
    } else if (
      zonaSeleccionada &&
      form.fecha_reserva &&
      form.estado !== 'Cancelada' &&
      cuposLibresZonaSeleccionada !== null &&
      personas > cuposLibresZonaSeleccionada
    ) {
      errs.numero_personas = `Solo quedan ${cuposLibresZonaSeleccionada} cupos disponibles en ${zonaSeleccionada.nombre} para el ${form.fecha_reserva}.`;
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
      const fechaGuardada = form.fecha_reserva;
      if (editandoId && esAdmin) {
        await actualizarReserva(editandoId, payload);
        mostrarAlerta('exito', `Reserva #${editandoId} actualizada correctamente.`);
      } else {
        const res = await crearReserva(payload);
        if (!esAdmin) {
          setUltimaReservaCliente(res.data.datos);
          mostrarAlerta(
            'exito',
            '¡Tu reserva fue registrada! Te confirmaremos pronto por WhatsApp.'
          );
        } else {
          mostrarAlerta('exito', 'Reserva registrada correctamente en el sistema.');
        }
      }
      setForm(formInicial);
      setEditandoId(null);
      setReservaOriginal(null);
      setErrores({});

      const tareas = [
        cargarZonas(),
        cargarDisponibilidad(filtroFecha || fechaGuardada || obtenerFechaHoyLocal()),
      ];
      if (esAdmin) {
        tareas.push(cargarReservasAdmin(filtroEstado));
      }
      await Promise.all(tareas);
    } catch (err) {
      mostrarAlerta('error', err.response?.data?.mensaje || 'No se pudo guardar la reserva.');
    }
  };

  const seleccionarParaEditar = (r) => {
    setEditandoId(r.id_reserva);
    setReservaOriginal(r);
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
    setReservaOriginal(null);
    setForm(formInicial);
    setErrores({});
  };

  const manejarCambioEstado = async (id, nuevoEstado) => {
    try {
      await cambiarEstadoReserva(id, nuevoEstado);
      mostrarAlerta('exito', `Reserva actualizada a estado: ${nuevoEstado}.`);
      await Promise.all([
        cargarZonas(),
        cargarReservasAdmin(filtroEstado),
        cargarDisponibilidad(fechaConsultaAforo),
      ]);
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
      await Promise.all([
        cargarZonas(),
        cargarReservasAdmin(filtroEstado),
        cargarDisponibilidad(fechaConsultaAforo),
      ]);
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
          {esAdmin
            ? 'Control de aforo acumulado en vivo por fecha, edición de reservas y confirmación por WhatsApp.'
            : 'Consulta los cupos libres en tiempo real y reserva tu mesa sin necesidad de crear cuenta.'}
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

      {/* Comprobante rápido para cliente público recién registrado */}
      {!esAdmin && ultimaReservaCliente && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Solicitud de reserva #{ultimaReservaCliente.id_reserva} registrada
              </p>
              <p className="mt-1 text-xs text-emerald-800">
                {ultimaReservaCliente.nombre_cliente} · {ultimaReservaCliente.zona_nombre} ·{' '}
                {normalizarFecha(ultimaReservaCliente.fecha_reserva)} a las{' '}
                {normalizarHora(ultimaReservaCliente.hora_reserva)} ·{' '}
                {ultimaReservaCliente.numero_personas} persona(s)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={construirEnlaceWhatsAppMirador(ultimaReservaCliente)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Avisar por WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setUltimaReservaCliente(null)}
                className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-100"
                aria-label="Cerrar aviso"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tarjetas de Zonas con Disponibilidad en Vivo (visible para todos) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Disponibilidad en vivo por zona
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">
            <Calendar className="h-3.5 w-3.5 text-amber-600" />
            Fecha consultada: {fechaConsultaAforo}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {zonas.map((z) => {
            const infoDisp = disponibilidadPorZona[String(z.id_zona)];
            const capacidad = Number(z.capacidad_maxima);
            const ocupados = infoDisp ? Number(infoDisp.ocupados) : 0;
            const libres = infoDisp ? Number(infoDisp.disponibles) : capacidad;
            const porcentaje =
              capacidad > 0 ? Math.min(100, Math.round((ocupados / capacidad) * 100)) : 0;

            const colorBarra =
              libres === 0
                ? 'bg-rose-600'
                : porcentaje >= 70
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';

            const badgeCupos =
              libres === 0
                ? 'bg-rose-100 text-rose-800'
                : porcentaje >= 70
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800';

            return (
              <div
                key={z.id_zona}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-bold text-stone-900">
                    <MapPin className="h-4 w-4 text-amber-600" />
                    {z.nombre}
                  </h2>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeCupos}`}>
                    {libres === 0 ? 'Llena' : `${libres} libres`}
                  </span>
                </div>

                <p className="mt-2 text-xs text-stone-500">{z.descripcion}</p>

                {/* Barra de ocupación */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-stone-700">
                    <span>
                      Ocupados: <strong>{ocupados}</strong> / {capacidad} pers.
                    </span>
                    <span className="text-stone-500">{porcentaje}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${colorBarra}`}
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </div>

                {esAdmin && (
                  <p className="mt-3 text-xs text-stone-500">
                    Histórico de reservas:{' '}
                    <strong className="text-stone-700">{z.total_reservas}</strong>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Formulario de Nueva / Editar Reserva (abierto para todos) */}
      <form
        onSubmit={manejarGuardarReserva}
        noValidate
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-stone-900">
            <CalendarDays className="h-5 w-5 text-amber-600" />
            {editandoId
              ? `Editar Reserva #${editandoId}`
              : esAdmin
                ? 'Registrar Nueva Reserva'
                : 'Reserva tu Mesa en el Mirador'}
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
              {zonas.map((z) => {
                const libres = obtenerCuposDisponiblesParaForm(z.id_zona);
                return (
                  <option key={z.id_zona} value={z.id_zona}>
                    {z.nombre} ({libres} libres de {z.capacidad_maxima})
                  </option>
                );
              })}
            </select>
            {errores.id_zona && <p className="mt-1 text-xs text-rose-600">{errores.id_zona}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Nombre completo *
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
              max={
                cuposLibresZonaSeleccionada !== null && cuposLibresZonaSeleccionada > 0
                  ? cuposLibresZonaSeleccionada
                  : undefined
              }
              value={form.numero_personas}
              onChange={(e) => setForm({ ...form, numero_personas: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
            />
            {errores.numero_personas ? (
              <p className="mt-1 text-xs text-rose-600">{errores.numero_personas}</p>
            ) : (
              zonaSeleccionada &&
              cuposLibresZonaSeleccionada !== null && (
                <p className="mt-1 text-xs text-stone-500">
                  Cupos disponibles el {fechaConsultaAforo}:{' '}
                  <strong
                    className={
                      cuposLibresZonaSeleccionada === 0
                        ? 'text-rose-600'
                        : 'text-emerald-700'
                    }
                  >
                    {cuposLibresZonaSeleccionada}
                  </strong>
                </p>
              )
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
            {editandoId ? 'Guardar Cambios' : 'Confirmar Reserva'}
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

      {/* Agenda completa: SOLO visible para el Administrador */}
      {esAdmin ? (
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
                    const urlWhatsApp = construirEnlaceWhatsAppCliente(r);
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
      ) : (
        !cargandoAuth && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-stone-300 bg-white p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-600">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-800">
                  Agenda interna de reservas protegida
                </p>
                <p className="text-xs text-stone-500">
                  La lista de clientes y controles de confirmación son exclusivos del administrador.
                </p>
              </div>
            </div>
            <Link
              to="/login"
              state={{ from: '/reservas' }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-600"
            >
              <Lock className="h-3.5 w-3.5" />
              Soy Administrador
            </Link>
          </div>
        )
      )}
    </div>
  );
}