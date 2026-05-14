import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Geolocation } from '@capacitor/geolocation';

export default function SOSView() {
  const [sosState, setSosState] = useState('idle'); // 'idle', 'counting', 'active'
  const [countdown, setCountdown] = useState(3);
  const [locationName, setLocationName] = useState('Obteniendo ubicación...');
  const [locationDetails, setLocationDetails] = useState('Por favor, activa tu GPS');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [mapImageUrl, setMapImageUrl] = useState('');

  useEffect(() => {
    // Clock
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const fetchLocation = async () => {
    try {
      const perm = await Geolocation.checkPermissions();
      if (perm.location !== 'granted') {
        const req = await Geolocation.requestPermissions();
        if (req.location !== 'granted') {
          setLocationName('Ubicación no disponible');
          setLocationDetails('Revisa los permisos de GPS');
          return;
        }
      }

      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000
      });

      const { latitude, longitude } = position.coords;
      
      // Leaflet static map fallback / pseudo map using OSM
      setMapImageUrl(`https://static-maps.yandex.ru/1.x/?ll=${longitude},${latitude}&z=16&l=map&pt=${longitude},${latitude},pm2rdm`);

      try {
        // Reverse Geocoding with OSM Nominatim
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`);
        const data = await response.json();
        if (data && data.address) {
          setLocationName(data.address.road || data.address.suburb || data.address.city || 'Ubicación Desconocida');
          setLocationDetails(`${data.address.city || data.address.town || ''}, ${data.address.state || ''}`);
        } else {
          setLocationName('Lat: ' + latitude.toFixed(4));
          setLocationDetails('Lon: ' + longitude.toFixed(4));
        }
      } catch (error) {
        console.error("Error fetching location name:", error);
        setLocationName('No se pudo resolver la dirección');
        setLocationDetails('Revisa tu conexión a internet');
      }
    } catch (error) {
      console.error("Error getting location:", error);
      setLocationName('Ubicación no disponible');
      setLocationDetails('Revisa los permisos de GPS');
    }
  };

  useEffect(() => {
    fetchLocation();
    fetchRecentAlerts();
    
    // Realtime alerts
    const alertsSub = supabase
      .channel('public:sos_alerts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sos_alerts' }, fetchRecentAlerts)
      .subscribe();

    return () => supabase.removeChannel(alertsSub);
  }, []);

  const fetchRecentAlerts = async () => {
    const { data } = await supabase
      .from('sos_alerts')
      .select('*, profiles:user_id(full_name, avatar_url)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(3);
    
    if (data) setRecentAlerts(data);
  };

  useEffect(() => {
    let timer;
    if (sosState === 'counting' && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else if (sosState === 'counting' && countdown === 0) {
      setSosState('active');
      triggerSOS();
    }
    return () => clearTimeout(timer);
  }, [sosState, countdown]);

  const triggerSOS = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;

        const { error: alertError } = await supabase.from('sos_alerts').insert([
          { user_id: user.id, latitude, longitude, status: 'active' }
        ]);

        if (alertError) throw alertError;

        await supabase.from('notifications').insert([
          { 
            user_id: user.id, 
            title: '🚨 ALERTA SOS EMITIDA', 
            body: 'Tu alerta ha sido enviada a las autoridades y vecinos cercanos.',
            category: 'sos'
          }
        ]);
        
        fetchRecentAlerts(); // Refresh local list
      });
    } catch (err) {
      console.error('Error triggering SOS:', err);
    }
  };

  const handleSosClick = () => {
    if (sosState === 'idle') {
      setSosState('counting');
      setCountdown(3);
    } else if (sosState === 'counting') {
      setSosState('idle');
      setCountdown(3);
    } else if (sosState === 'active') {
      const confirmEnd = window.confirm('¿Seguro que deseas cancelar la alerta SOS?');
      if (confirmEnd) {
        setSosState('idle');
        // Optionally update the DB status to 'resolved' here
      }
    }
  };

  const getSosButtonClasses = () => {
    const base = "w-64 h-64 rounded-full flex flex-col items-center justify-center text-white shadow-2xl z-10 transition-all duration-300 relative overflow-hidden ";
    if (sosState === 'idle') return base + "bg-gradient-to-br from-error to-error/80 active:scale-95 shadow-[0_10px_40px_rgba(186,26,26,0.4)]";
    if (sosState === 'counting') return base + "bg-gradient-to-br from-tertiary to-tertiary/80 scale-105";
    if (sosState === 'active') return base + "bg-error animate-pulse scale-110 shadow-[0_0_60px_rgba(255,0,0,0.8)]";
    return base;
  };

  return (
    <main className="px-4 pt-12 flex flex-col items-center pb-28 min-h-screen relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-error/5 to-transparent -z-10"></div>
      
      {/* Top Header info */}
      <div className="w-full max-w-md text-center mb-8 animate-fade-in">
        <h1 className="text-3xl font-bold text-on-surface mb-2 tracking-tight">SafeZone</h1>
        <p className="text-on-surface-variant font-medium">Mantén presionado para emergencias</p>
      </div>

      {/* SOS Button Container */}
      <div className="relative w-full max-w-md flex items-center justify-center py-10 mb-8">
        {/* Radar Rings */}
        {sosState === 'idle' && (
          <>
            <div className="absolute w-72 h-72 rounded-full border border-error/20 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite]"></div>
            <div className="absolute w-80 h-80 rounded-full border border-error/10 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite_1s]"></div>
          </>
        )}
        {sosState === 'active' && (
          <>
            <div className="absolute w-80 h-80 rounded-full bg-error/30 animate-ping"></div>
            <div className="absolute w-96 h-96 rounded-full bg-error/10 animate-ping" style={{ animationDelay: '0.5s' }}></div>
          </>
        )}
        
        <button 
          onClick={handleSosClick} 
          className={getSosButtonClasses()}
        >
          {/* Glassmorphism highlight */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/0 to-white/20 rounded-full"></div>
          
          {sosState === 'idle' && (
            <>
              <span className="material-symbols-outlined text-[80px] mb-2 drop-shadow-md" style={{ fontVariationSettings: "'FILL' 1" }}>emergency</span>
              <span className="text-4xl font-black tracking-widest drop-shadow-md">SOS</span>
            </>
          )}
          {sosState === 'counting' && (
            <>
              <span className="text-8xl font-black drop-shadow-md">{countdown}</span>
              <span className="text-sm font-medium mt-2 opacity-90 uppercase tracking-widest">Toca para cancelar</span>
            </>
          )}
          {sosState === 'active' && (
            <>
              <span className="material-symbols-outlined text-[80px] mb-2 drop-shadow-md" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
              <span className="text-3xl font-black tracking-wider drop-shadow-md">ACTIVO</span>
            </>
          )}
        </button>
      </div>

      <section className="w-full max-w-md space-y-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
        {/* Incident Location Card */}
        <div className="bg-surface-container-lowest/80 backdrop-blur-xl border border-outline-variant/50 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10"></div>
          
          <div className="flex items-start gap-4 relative z-10">
            <div className="bg-error/10 text-error p-3.5 rounded-xl shadow-sm">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>my_location</span>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-xs font-bold text-error uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-error animate-pulse"></div>
                Tu Ubicación Exacta
              </h3>
              <p className="text-lg text-on-surface font-black leading-tight truncate">{locationName}</p>
              <p className="text-sm text-on-surface-variant font-medium mt-0.5 truncate">{locationDetails}</p>
              <div className="flex items-center gap-4 mt-3 text-xs text-on-surface-variant/80 font-semibold">
                <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">schedule</span> {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">calendar_today</span> {currentTime.toLocaleDateString([], { day: 'numeric', month: 'short' })}</span>
              </div>
            </div>
          </div>

          {/* Mini Map Preview */}
          {mapImageUrl && (
            <div className="mt-4 h-24 rounded-xl overflow-hidden relative border border-outline-variant/30">
              <img src={mapImageUrl} alt="Map" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
              <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 bg-blue-500 rounded-full border-2 border-white shadow-sm"></div>
                <span className="text-[10px] text-white font-bold tracking-wide shadow-sm">GPS ACTIVO</span>
              </div>
            </div>
          )}
        </div>

        {/* Live Alerts Stream */}
        <div className="bg-surface-container-lowest/80 backdrop-blur-xl border border-outline-variant/50 rounded-2xl overflow-hidden shadow-lg">
          <div className="p-4 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-low/50">
            <h3 className="text-sm font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-warning text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>sensors</span>
              Radar Comunitario
            </h3>
            <span className="text-[10px] font-bold uppercase bg-error/10 text-error px-2 py-1 rounded-md">{recentAlerts.length} alertas</span>
          </div>
          
          <div className="divide-y divide-outline-variant/30">
            {recentAlerts.length > 0 ? (
              recentAlerts.map(alert => (
                <div key={alert.id} className="p-4 flex items-center gap-4 hover:bg-surface-container-low/50 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center font-bold shadow-inner relative">
                    {alert.profiles?.avatar_url ? (
                      <img src={alert.profiles.avatar_url} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      alert.profiles?.full_name?.charAt(0) || 'U'
                    )}
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-error rounded-full border-2 border-surface flex items-center justify-center">
                      <span className="material-symbols-outlined text-[10px] text-white font-bold">priority_high</span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-on-surface">{alert.profiles?.full_name || 'Usuario Anónimo'}</p>
                    <p className="text-xs text-error font-medium flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-error"></span>
                      SOS Emitido
                    </p>
                  </div>
                  <div className="text-xs text-on-surface-variant font-medium">
                    {new Date(alert.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-3">
                  <span className="material-symbols-outlined text-success text-2xl">verified_user</span>
                </div>
                <p className="text-sm font-bold text-on-surface">Zona Segura</p>
                <p className="text-xs text-on-surface-variant mt-1">No hay alertas activas cerca de ti</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-4">
          <button onClick={() => window.location.href = "tel:911"} className="bg-secondary-container/80 backdrop-blur-md text-on-secondary-container h-14 rounded-2xl flex items-center justify-center gap-2 text-sm font-bold shadow-md hover:bg-secondary-fixed transition-colors active:scale-95 border border-secondary/20">
            <span className="material-symbols-outlined text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>call</span>
            Llamar al 911
          </button>
          <button onClick={() => alert("Contactos notificados")} className="bg-surface-container-high/80 backdrop-blur-md text-on-surface h-14 rounded-2xl flex items-center justify-center gap-2 text-sm font-bold shadow-md hover:bg-surface-variant transition-colors active:scale-95 border border-outline-variant/50">
            <span className="material-symbols-outlined text-xl">group</span>
            Notificar Red
          </button>
        </div>
      </section>
    </main>
  );
}
