import { NavLink } from 'react-router-dom';

const enlaces = [
  { to: '/', texto: 'Diseño', fin: true },
  { to: '/catalogo', texto: 'Catálogo' },
  { to: '/costos', texto: 'Calculadora' },
];

export default function NavBar() {
  return (
    <header className="site-header no-print flex h-14 shrink-0 items-center gap-3 px-4">
      <div className="flex items-center gap-2.5">
        <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="1" y="1" width="30" height="30" rx="15" fill="#6b4a3a" />
          <path d="M8 22V10h2.5l5.5 7 5.5-7H24v12h-2.8v-7.5L16 21l-5.2-6.5V22z" fill="#f3eee6" />
        </svg>
        <span className="brand-lockup"><strong>E&amp;K Rojitas</strong><small>Revestimientos · Diseño</small></span>
      </div>
      <nav className="flex h-full items-stretch gap-1" aria-label="Principal">
        {enlaces.map((e) => (
          <NavLink
            key={e.to}
            to={e.to}
            end={e.fin}
            className={({ isActive }) =>
              `site-nav-link flex items-center whitespace-nowrap border-b-2 px-2.5 text-sm font-medium sm:px-3 transition-colors ${
                isActive ? 'is-active' : ''
              }`
            }
          >
            {e.texto}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
