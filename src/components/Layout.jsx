import { Outlet, Link, useLocation } from 'react-router-dom';

export default function Layout() {
  const location = useLocation();
  const path = location.pathname;

  const getNavClass = (match) => {
    return path === match 
      ? "flex flex-col items-center justify-center bg-secondary-container text-on-secondary-container rounded-full px-4 py-1 active:scale-90 transition-all duration-200"
      : "flex flex-col items-center justify-center text-on-surface-variant px-4 py-1 hover:bg-surface-container-low transition-all duration-200";
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-transparent relative z-10">
      {/* Header */}
      <header className="bg-surface/80 backdrop-blur-md border-b border-outline-variant shadow-sm flex justify-between items-center px-container-padding h-16 w-full flex-shrink-0 z-50">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L3 6V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V6L12 2Z" fill="url(#paint0_linear)" stroke="#d32f2f" strokeWidth="2" strokeLinejoin="round"/>
              <path d="M12 2L3 6V11C3 16.55 6.84 21.74 12 23C12 23 12 2 12 2Z" fill="#ff5252" fillOpacity="0.5"/>
              <circle cx="12" cy="11" r="3" fill="white"/>
              <defs>
                <linearGradient id="paint0_linear" x1="12" y1="2" x2="12" y2="23" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#ff8a80"/>
                  <stop offset="1" stopColor="#ff1744"/>
                </linearGradient>
              </defs>
            </svg>
            <span className="text-title-lg font-headline-md font-bold text-primary tracking-tight" style={{textShadow: '0 1px 2px rgba(255,255,255,0.8)'}}>SafeZone</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/chat" className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors">
            <span className="material-symbols-outlined text-primary">chat</span>
          </Link>
          <Link to="/settings" className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors">
            <span className="material-symbols-outlined text-primary">settings</span>
          </Link>
        </div>
      </header>

      {/* Main Content Area - Scrollable */}
      <main className="flex-1 overflow-y-auto pb-24">
        <Outlet />
      </main>

      {/* Bottom Navigation - Fixed */}
      <nav className="flex-shrink-0 flex justify-around items-center h-20 pb-safe px-2 bg-surface/90 backdrop-blur-md border-t border-outline-variant shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] rounded-t-xl z-50">
        <Link to="/sos" className={getNavClass("/sos")}>
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>emergency</span>
          <span className="font-label-sm text-label-sm">SOS</span>
        </Link>
        <Link to="/map" className={getNavClass("/map")}>
          <span className="material-symbols-outlined">map</span>
          <span className="font-label-sm text-label-sm">Mapa</span>
        </Link>
        <Link to="/feed" className={getNavClass("/feed")}>
          <span className="material-symbols-outlined">rss_feed</span>
          <span className="font-label-sm text-label-sm">Feed</span>
        </Link>
        <Link to="/report" className={getNavClass("/report")}>
          <span className="material-symbols-outlined">photo_camera</span>
          <span className="font-label-sm text-label-sm">Reportar</span>
        </Link>
        <Link to="/history" className={getNavClass("/history")}>
          <span className="material-symbols-outlined">notifications</span>
          <span className="font-label-sm text-label-sm">Alertas</span>
        </Link>
      </nav>
    </div>
  );
}

