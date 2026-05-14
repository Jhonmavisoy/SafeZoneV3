import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { MapContainer, TileLayer, Marker, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

export default function IncidentDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [address, setAddress] = useState({ main: 'Cargando ubicación...', sub: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchIncident();
  }, [id]);

  const fetchIncident = async () => {
    try {
      const { data, error } = await supabase
        .from('incidents')
        .select('*, profiles:user_id(full_name, avatar_url)')
        .eq('id', id)
        .single();

      if (error) throw error;
      setIncident(data);
      if (data) {
        reverseGeocode(data.latitude, data.longitude);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const reverseGeocode = async (lat, lon) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`);
      const data = await response.json();
      if (data.display_name) {
        const parts = data.display_name.split(',');
        setAddress({
          main: parts[0] + (parts[1] ? `, ${parts[1]}` : ''),
          sub: parts.slice(2, 5).join(',').trim()
        });
      }
    } catch (err) {
      setAddress({ main: `${lat.toFixed(4)}, ${lon.toFixed(4)}`, sub: 'Dirección no disponible' });
    }
  };

  if (loading) return <div className="text-center py-20">Cargando detalles...</div>;
  if (!incident) return <div className="text-center py-20">Incidente no encontrado</div>;

  return (
    <main className="max-w-2xl mx-auto pb-24">
      <div className="flex items-center gap-4 p-4 bg-surface sticky top-0 z-[1000] border-b border-outline-variant">
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container-low">
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h2 className="text-headline-sm font-bold text-on-surface truncate">{incident.title}</h2>
      </div>

      <div className="p-4 space-y-6">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 flex gap-4 items-start border-b border-outline-variant">
            <div className="w-10 h-10 rounded-lg bg-error-container text-error flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined">location_on</span>
            </div>
            <div className="flex-1">
              <h4 className="text-label-sm font-bold text-on-surface-variant uppercase tracking-wider">UBICACIÓN DEL INCIDENTE</h4>
              <p className="text-body-lg font-bold text-on-surface">{address.main}</p>
              <p className="text-body-sm text-on-surface-variant">{address.sub}</p>
              <div className="flex gap-4 mt-2">
                <span className="text-label-sm text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">schedule</span>
                  {new Date(incident.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="text-label-sm text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                  {new Date(incident.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
          
          <div className="aspect-[2/1] w-full z-0">
            <MapContainer 
              center={[incident.latitude, incident.longitude]} 
              zoom={16} 
              style={{ height: '100%', width: '100%' }}
              zoomControl={false}
              dragging={false}
              touchZoom={false}
              scrollWheelZoom={false}
            >
              <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
              <Circle center={[incident.latitude, incident.longitude]} radius={100} pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.2 }} />
              <Marker position={[incident.latitude, incident.longitude]} />
            </MapContainer>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex gap-3 items-center">
            <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-lg font-bold overflow-hidden">
              {incident.profiles?.avatar_url ? (
                <img src={incident.profiles.avatar_url} className="w-full h-full object-cover" />
              ) : (
                incident.profiles?.full_name?.charAt(0).toUpperCase() || 'U'
              )}
            </div>
            <div>
              <h4 className="font-bold text-on-surface">{incident.profiles?.full_name || 'Vecino Anónimo'}</h4>
              <p className="text-label-sm text-on-surface-variant">Reportó esta situación</p>
            </div>
          </div>
          
          <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/30">
             <p className="text-body-md text-on-surface leading-relaxed">
               {incident.description}
             </p>
          </div>
        </div>

        <div className="space-y-3">
          <button onClick={() => window.location.href = 'tel:911'} className="w-full h-14 bg-[#4285F4] text-white font-bold rounded-xl flex items-center justify-center gap-3 shadow-md active:scale-95 transition-transform">
            <span className="material-symbols-outlined">call</span>
            Llamar al 911
          </button>
          
          <div className="grid grid-cols-2 gap-3">
            <button className="h-14 border border-outline-variant rounded-xl flex items-center justify-center gap-2 font-bold text-on-surface hover:bg-surface-container-low transition-colors">
              <span className="material-symbols-outlined">share</span>
              Compartir
            </button>
            <button className="h-14 border border-outline-variant rounded-xl flex items-center justify-center gap-2 font-bold text-on-surface hover:bg-surface-container-low transition-colors">
              <span className="material-symbols-outlined">report_problem</span>
              Falso
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
