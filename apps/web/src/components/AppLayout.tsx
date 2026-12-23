import { BookOpen, CalendarDays, Camera, Sprout } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';

const TABS = [
  { to: '/coleccion', label: 'Colección', Icon: Sprout },
  { to: '/calendario', label: 'Calendario', Icon: CalendarDays },
  { to: '/diagnostico', label: 'Diagnóstico', Icon: Camera },
  { to: '/bitacora', label: 'Bitácora', Icon: BookOpen },
];

/** Marco de la app: contenido con scroll y barra inferior de 4 pestañas. */
export function AppLayout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-paper">
      <main className="flex flex-1 flex-col gap-5 px-5 pt-8 pb-28">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}

export function BottomNav() {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex h-[76px] max-w-md items-center justify-around pb-2">
        {TABS.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-12 min-w-[72px] flex-col items-center justify-center gap-1 text-xs no-underline ${
                isActive ? 'font-semibold text-moss' : 'font-medium text-quiet'
              }`
            }
          >
            <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
