import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Carta from './pages/Carta';
import ProductoDetalle from './pages/ProductoDetalle';
import AdminCarta from './pages/AdminCarta';
import Reservas from './pages/Reservas';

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
      </div>
    </BrowserRouter>
  );
}