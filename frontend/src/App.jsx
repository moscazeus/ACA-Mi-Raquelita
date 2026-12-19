import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Carta from './pages/Carta';
import ProductoDetalle from './pages/ProductoDetalle';
import AdminCarta from './pages/AdminCarta';
import Reservas from './pages/Reservas';

const WHATSAPP_MIRADOR =
  'https://wa.me/573502211814?text=' +
  encodeURIComponent(
    'Hola Mirador y Café Mi Raquelita ☕🌄, quiero más información sobre la carta y las reservas.'
  );

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-stone-50 text-stone-900">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/carta" element={<Carta />} />
            <Route path="/producto/:id" element={<ProductoDetalle />} />
            <Route path="/admin-carta" element={<AdminCarta />} />
            <Route path="/reservas" element={<Reservas />} />
          </Routes>
        </main>
        <footer className="mt-12 border-t border-stone-200 bg-white py-6 text-center text-xs text-stone-500">
          Mirador y Café Mi Raquelita · Plataforma Web Full-Stack (ACA Desarrollo Web - CUN)
        </footer>

        {/* Botón flotante de WhatsApp Business */}
        <a
          href={WHATSAPP_MIRADOR}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Escribir al WhatsApp de Mirador y Café Mi Raquelita"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:scale-105 hover:bg-emerald-700"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="hidden sm:inline">WhatsApp Mi Raquelita</span>
        </a>
      </div>
    </BrowserRouter>
  );
}