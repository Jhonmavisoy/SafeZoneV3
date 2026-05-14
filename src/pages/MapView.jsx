import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { supabase } from '../lib/supabase';

// Fix for default Leaflet markers in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Helper to get color and icon based on category
const getIncidentStyles = (category) => {
  switch (category?.toLowerCase()) {
    case 'seguridad': return { bg: '#ba1a1a', icon: 'local_police' }; // error
    case 'tráfico': return { bg: '#b3261e', icon: 'traffic' }; // warning roughly (or orange/amber)
    case 'mascota perdida': return { bg: '#93000a', icon: 'pets' }; // tertiary
    case 'mantenimiento': return { bg: '#005cbb', icon: 'build' }; // blue
    case 'evento': return { bg: '#146c2e', icon: 'event' }; // green
    default: return { bg: '#410002', icon: 'info' }; // secondary
  }
};

const getIncidentIcon = (category) => {
  const styles = getIncidentStyles(category);
  return new L.DivIcon({
    className: 'custom-div-icon',
    html: `<div style="background-color: ${styles.bg}; color: white; padding: 6px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; justify-center: center;"><span class="material-symbols-outlined" style="font-size: 20px; font-variation-settings: 'FILL' 1">${styles.icon}</span></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
  });
};

// Custom Pulsing SOS Icon
const sosIcon = new L.DivIcon({
  className: 'sos-marker',
  html: `<div class="sos-pulse" style="width: 24px; height: 24px; background-color: #ff0000; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 15px rgba(255,0,0,0.8);"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12]
});

// Component to dynamically set map center
function ChangeView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

import { Geolocation } from '@capacitor/geolocation';

export default function MapView() {
  const [position, setPosition] = useState([0.8122, -77.7175]); // Default to Tulcán
  const [hasLocation, setHasLocation] = useState(false);
  const [incidents, setIncidents] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    const requestLocation = async () => {
      try {
        const permissions = await Geolocation.checkPermissions();
        if (permissions.location !== 'granted') {
          const request = await Geolocation.requestPermissions();
          if (request.location !== 'granted') {
            console.error('Permission denied');
            return;
          }
        }

        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true
        });
        
        if (pos) {
          setPosition([pos.coords.latitude, pos.coords.longitude]);
          setHasLocation(true);
        }
      } catch (err) {
        console.error("Error getting location", err);
      }
    };

    requestLocation();
    fetchData();

    // Set up real-time subscriptions
    const incidentSub = supabase.channel('map:incidents').on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, fetchData).subscribe();
    const sosSub = supabase.channel('map:sos').on('postgres_changes', { event: '*', schema: 'public', table: 'sos_alerts' }, fetchData).subscribe();

    return () => {
      supabase.removeChannel(incidentSub);
      supabase.removeChannel(sosSub);
    };
  }, []);

  const fetchData = async () => {
    const { data: incidentData } = await supabase
      .from('incidents')
      .select('*, profiles:user_id(full_name)')
      .order('created_at', { ascending: false });
    
    const { data: sosData } = await supabase
      .from('sos_alerts')
      .select('*, profiles:user_id(full_name)')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (incidentData) setIncidents(incidentData);
    if (sosData) setSosAlerts(sosData);
  };

  return (
    <main className="relative w-full h-[calc(100vh-144px)] overflow-hidden">
      <div className="absolute inset-0 z-0">
        <MapContainer 
          center={position} 
          zoom={15} 
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
        >
          <ChangeView center={position} zoom={15} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />
          
          {hasLocation && (
            <Marker position={position}>
              <Popup>Tu ubicación actual</Popup>
            </Marker>
          )}

          {/* Incident Markers */}
          {incidents.map((incident) => (
            <Marker 
              key={incident.id} 
              position={[incident.latitude, incident.longitude]}
              icon={getIncidentIcon(incident.category)}
              eventHandlers={{ click: () => setSelectedItem({ ...incident, type: 'incident' }) }}
            >
              <Popup>
                <div className="min-w-[150px]">
                  <h4 className="font-bold text-error">{incident.category}</h4>
                  <p className="text-body-sm font-bold">{incident.title}</p>
                  <p className="text-label-sm text-on-surface-variant">Exacto: {new Date(incident.created_at).toLocaleTimeString()}</p>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* SOS Markers & Zones */}
          {sosAlerts.map((sos) => (
            <div key={sos.id}>
              <Circle 
                center={[sos.latitude, sos.longitude]}
                radius={80}
                pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.15, weight: 1 }}
              />
              <Marker 
                position={[sos.latitude, sos.longitude]}
                icon={sosIcon}
                eventHandlers={{ click: () => setSelectedItem({ ...sos, type: 'sos' }) }}
              >
                <Popup>
                  <div className="min-w-[150px] text-center">
                    <h4 className="font-bold text-error animate-pulse">¡ALERTA SOS ACTIVA!</h4>
                    <p className="text-body-sm font-bold">Usuario: {sos.profiles?.full_name || 'Desconocido'}</p>
                    <p className="text-label-sm text-on-surface-variant">Emitida: {new Date(sos.created_at).toLocaleTimeString()}</p>
                  </div>
                </Popup>
              </Marker>
            </div>
          ))}
        </MapContainer>
      </div>

      {/* Floating Card Detail */}
      {selectedItem && (
        <div className="absolute bottom-6 left-5 z-[500] w-[calc(100%-40px)] md:w-96">
          <div className={`bg-surface-container-lowest/95 backdrop-blur-md border rounded-2xl shadow-2xl p-5 animate-slide-up ${selectedItem.type === 'sos' ? 'border-error ring-1 ring-error' : 'border-outline-variant'}`}>
            <div className="flex justify-between items-start mb-3">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${selectedItem.type === 'sos' ? 'bg-error text-white' : 'bg-primary/10 text-primary'}`}>
                {selectedItem.type === 'sos' ? 'EMERGENCIA SOS' : selectedItem.category}
              </span>
              <button onClick={() => setSelectedItem(null)} className="text-on-surface-variant"><span className="material-symbols-outlined">close</span></button>
            </div>
            
            <h3 className="text-body-lg font-bold">{selectedItem.type === 'sos' ? `Alerta de ${selectedItem.profiles?.full_name}` : selectedItem.title}</h3>
            <p className="text-label-sm text-on-surface-variant mb-4">{new Date(selectedItem.created_at).toLocaleString()}</p>
            
            {selectedItem.description && <p className="text-body-md text-on-surface mb-4 line-clamp-2">{selectedItem.description}</p>}
            
            <div className="flex gap-2">
              <button onClick={() => window.location.href = 'tel:911'} className="flex-1 bg-error py-3 rounded-xl text-white font-bold flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-transform">
                <span className="material-symbols-outlined">phone</span>
                {selectedItem.type === 'sos' ? 'AYUDAR' : '911'}
              </button>
              <button className="flex-1 bg-surface-container-high py-3 rounded-xl text-on-surface-variant font-bold flex items-center justify-center gap-2">
                <span className="material-symbols-outlined">share</span>
                AVISAR
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
