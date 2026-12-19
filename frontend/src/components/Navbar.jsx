import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Coffee,
  LayoutDashboard,
  UtensilsCrossed,
  Settings,
  CalendarDays,
  Menu,
  X,
} from 'lucide-react';

const enlaces = [
  { to: '/', label: 'Inicio', icon: LayoutDashboard },
  { to: '/carta', label: 'Carta Digital', icon: UtensilsCrossed },
  { to: '/admin-carta', label: 'Gestionar Carta', icon: Settings },
  { to: '/reservas', label: 'Reservas', icon: CalendarDays },
];

export default function Navbar() {
  const [menuAbierto, setMenuAbierto] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-stone-900 text-amber-50 shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Marca */}
        <NavLink to="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-600 text-white shadow">
            <Coffee className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight tracking-wide text-white">
              Mi Raquelita
            </p>
            <p className="text-xs text-amber-300">Mirador y Café de Especialidad</p>
          </div>
        </NavLink>

        {/* Menú de escritorio */}
        <nav className="hidden items-center gap-1 md:flex">
          {enlaces.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Botón menú móvil */}
        <button
          type="button"
          onClick={() => setMenuAbierto(!menuAbierto)}
          className="rounded-lg p-2 text-stone-300 hover:bg-stone-800 hover:text-white md:hidden"
          aria-label="Abrir menú"
        >
          {menuAbierto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Menú desplegable en móvil */}
      {menuAbierto && (
        <nav className="border-t border-stone-800 bg-stone-900 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {enlaces.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMenuAbierto(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-amber-600 text-white'
                      : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}