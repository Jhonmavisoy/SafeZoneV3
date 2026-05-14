import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Camera, CameraResultType } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';

// Fix Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function LocationPicker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return position ? <Marker position={position} /> : null;
}

export default function ReportView() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    category: 'Seguridad',
    title: '',
    description: ''
  });
  const [location, setLocation] = useState({ lat: 0.8122, lng: -77.7175 }); // Default Tulcán
  const [photo, setPhoto] = useState(null);

  useEffect(() => {
    handleGetLocation();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleGetLocation = async () => {
    try {
      const permissions = await Geolocation.checkPermissions();
      if (permissions.location !== 'granted') {
        await Geolocation.requestPermissions();
      }
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true });
      setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    } catch (err) {
      console.warn('Ubicación no disponible', err);
    }
  };

  const takePhoto = async () => {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64
      });
      setPhoto(`data:image/jpeg;base64,${image.base64String}`);
    } catch (err) {
      console.error('Error al tomar foto:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.description) {
      alert('Por favor completa el título y la descripción.');
      return;
    }
    
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Debes iniciar sesión");

      let imageUrl = null;
      if (photo) {
        // In a real app, we would upload to Supabase Storage.
        // For now, we'll use the base64 or a placeholder if the user just wants the function.
        // Note: Base64 in DB is not ideal but works for small images.
        // For this demo, let's just use a placeholder to avoid DB size limits if any.
        imageUrl = photo; 
      }

      const { error } = await supabase.from('incidents').insert([
        {
          user_id: user.id,
          category: formData.category,
          title: formData.title,
          description: formData.description,
          latitude: location.lat,
          longitude: location.lng,
          image_url: imageUrl
        }
      ]);

      if (error) throw error;
      navigate('/feed');
    } catch (error) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 space-y-6 pb-24 h-full">
      <h2 className="text-headline-md font-bold text-primary">Crear Reporte</h2>
      
      <form onSubmit={handleSubmit} className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-6 shadow-lg space-y-5">
        <div>
          <label className="block text-label-bold text-on-surface-variant mb-2">Categoría</label>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {['Seguridad', 'Tráfico', 'Mascota Perdida', 'Evento'].map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setFormData(p => ({...p, category: cat}))}
                className={`px-4 py-2 rounded-full whitespace-nowrap text-label-sm font-bold transition-all ${formData.category === cat ? 'bg-primary text-white shadow-md scale-105' : 'bg-surface-container-low text-on-surface-variant border border-outline-variant'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-label-bold text-on-surface-variant mb-2">Título del reporte</label>
          <input 
            type="text" 
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            placeholder="Ej. Robo detectado en el parque" 
            className="w-full h-14 px-4 rounded-2xl bg-surface-container-low border border-outline-variant focus:ring-2 focus:ring-primary focus:outline-none transition-all" 
          />
        </div>

        <div>
          <label className="block text-label-bold text-on-surface-variant mb-2">Descripción</label>
          <textarea 
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Detalla lo que está sucediendo..." 
            className="w-full h-32 p-4 rounded-2xl bg-surface-container-low border border-outline-variant focus:ring-2 focus:ring-primary focus:outline-none resize-none transition-all"
          ></textarea>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-label-bold text-on-surface-variant">Ubicación</label>
            <button type="button" onClick={handleGetLocation} className="text-primary flex items-center gap-1 text-label-sm font-bold">
              <span className="material-symbols-outlined text-[18px]">my_location</span> Recalibrar
            </button>
          </div>
          <div className="h-48 rounded-2xl overflow-hidden border border-outline-variant shadow-inner relative z-0">
            <MapContainer center={[location.lat, location.lng]} zoom={15} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
              <LocationPicker position={location} setPosition={setLocation} />
            </MapContainer>
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-label-bold text-on-surface-variant">Evidencia (Foto)</label>
          {photo ? (
            <div className="relative rounded-2xl overflow-hidden border border-outline-variant shadow-md">
              <img src={photo} className="w-full h-48 object-cover" alt="Preview" />
              <button 
                type="button" 
                onClick={() => setPhoto(null)} 
                className="absolute top-2 right-2 w-8 h-8 bg-error text-white rounded-full flex items-center justify-center shadow-lg active:scale-90"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          ) : (
            <button 
              type="button" 
              onClick={takePhoto} 
              className="w-full h-32 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high transition-all active:scale-95"
            >
              <span className="material-symbols-outlined text-[32px] text-primary">photo_camera</span>
              <span className="text-label-bold">TOMAR FOTO</span>
            </button>
          )}
        </div>
        
        <button 
          type="submit" 
          disabled={loading} 
          className="w-full h-16 bg-primary text-white font-bold rounded-2xl flex items-center justify-center gap-3 shadow-lg hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>ENVIANDO...</span>
            </div>
          ) : (
            <>
              <span className="material-symbols-outlined">publish</span>
              <span>PUBLICAR REPORTE</span>
            </>
          )}
        </button>
      </form>
    </main>
  );
}

