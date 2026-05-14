import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

export default function SettingsView() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedPhoto, setEditedPhoto] = useState('');
  const [editedPhone, setEditedPhone] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (data) {
        setProfile(data);
        setEditedName(data.full_name || '');
        setEditedPhoto(data.avatar_url || '');
        setEditedPhone(data.phone_number || '');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const [uploading, setUploading] = useState(false);

  const handleImageUpload = async (e) => {
    try {
      setUploading(true);
      const file = e.target.files[0];
      if (!file) return;

      const { data: { user } } = await supabase.auth.getUser();
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      // Upload image
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      setEditedPhoto(publicUrl);
      setProfile(prev => ({ ...prev, avatar_url: publicUrl }));
      
      // Update profile in DB
      await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', user.id);

      alert('Imagen subida con éxito');
    } catch (error) {
      alert('Error al subir imagen (Asegúrate de crear el bucket "avatars" en Supabase Storage): ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('profiles')
        .update({ 
          full_name: editedName,
          avatar_url: editedPhoto,
          phone_number: editedPhone
        })
        .eq('id', user.id);

      if (error) throw error;
      setProfile(prev => ({ 
        ...prev, 
        full_name: editedName,
        avatar_url: editedPhoto,
        phone_number: editedPhone
      }));
      setIsEditing(false);
      alert('Perfil actualizado con éxito');
    } catch (error) {
      alert('Error al actualizar el perfil: ' + error.message);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };

  if (loading) return <div className="text-center py-20">Cargando perfil...</div>;

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 space-y-6 pb-24">
      <h2 className="text-headline-md font-headline-md text-primary font-bold">Configuración</h2>
      
      {/* Profile Section */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="relative group">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-primary/20 bg-surface-container-high flex items-center justify-center shadow-inner relative">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-5xl text-primary/40">person</span>
              )}
              {uploading && (
                <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}
            </div>
            <label className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="material-symbols-outlined text-white">photo_camera</span>
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleImageUpload} 
                className="hidden" 
                disabled={uploading}
              />
            </label>
          </div>

          <div className="w-full space-y-3">
            {isEditing ? (
              <div className="space-y-4">
                <div className="text-left">
                  <label className="text-label-sm font-bold text-primary px-1">NOMBRE COMPLETO</label>
                  <input 
                    type="text" 
                    value={editedName} 
                    onChange={(e) => setEditedName(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl border border-outline-variant focus:ring-2 focus:ring-primary focus:outline-none bg-surface-container-low"
                    placeholder="Tu nombre"
                  />
                </div>
                <div className="text-left">
                  <label className="text-label-sm font-bold text-primary px-1">URL DE FOTO (EJ. UNSPLASH)</label>
                  <input 
                    type="text" 
                    value={editedPhoto} 
                    onChange={(e) => setEditedPhoto(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl border border-outline-variant focus:ring-2 focus:ring-primary focus:outline-none bg-surface-container-low"
                    placeholder="https://link-a-tu-foto.com/foto.jpg"
                  />
                </div>
                <div className="text-left">
                  <label className="text-label-sm font-bold text-primary px-1">TELÉFONO</label>
                  <input 
                    type="text" 
                    value={editedPhone} 
                    onChange={(e) => setEditedPhone(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl border border-outline-variant focus:ring-2 focus:ring-primary focus:outline-none bg-surface-container-low"
                    placeholder="099 999 9999"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button onClick={handleUpdateProfile} className="flex-1 h-12 bg-primary text-white rounded-xl font-bold shadow-md active:scale-95 transition-transform">GUARDAR CAMBIOS</button>
                  <button onClick={() => setIsEditing(false)} className="h-12 px-6 bg-surface-container-high text-on-surface rounded-xl font-bold">CANCELAR</button>
                </div>
              </div>
            ) : (
              <>
                <h3 className="text-headline-sm font-bold text-on-surface">{profile?.full_name || 'Usuario SafeZone'}</h3>
                <div className="flex flex-wrap justify-center gap-2">
                  <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-label-sm font-bold">Guardián Nivel 1</span>
                  <span className="bg-secondary-container text-on-secondary-container px-3 py-1 rounded-full text-label-sm font-bold">{profile?.phone_number || 'Sin teléfono'}</span>
                </div>
                <button 
                  onClick={() => setIsEditing(true)}
                  className="mt-4 text-primary font-bold flex items-center justify-center gap-2 mx-auto hover:underline"
                >
                  <span className="material-symbols-outlined text-[18px]">edit</span>
                  Editar perfil completo
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {/* Contactos de Emergencia */}
        <section>
          <h4 className="font-label-bold text-label-sm text-primary uppercase tracking-wider mb-2 px-1">Seguridad Avanzada</h4>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
            <button onClick={() => navigate('/contacts')} className="w-full p-4 flex items-center justify-between hover:bg-surface-container-low transition-colors border-b border-outline-variant">
              <div className="flex items-center gap-4 text-on-surface">
                <div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                  <span className="material-symbols-outlined">group</span>
                </div>
                <div className="text-left">
                  <span className="block font-bold text-body-md">Contactos de Confianza</span>
                  <span className="text-label-sm text-on-surface-variant">Personas que verán tu SOS</span>
                </div>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
            </button>
            
            <div className="w-full p-4 flex items-center justify-between">
              <div className="flex items-center gap-4 text-on-surface">
                <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
                  <span className="material-symbols-outlined">volume_up</span>
                </div>
                <div className="text-left">
                  <span className="block font-bold text-body-md">Botón de Volumen SOS</span>
                  <span className="text-label-sm text-on-surface-variant">Activa SOS presionando Vol+ y Vol-</span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={localStorage.getItem('hardware_sos_enabled') !== 'false'}
                  onChange={(e) => {
                    localStorage.setItem('hardware_sos_enabled', e.target.checked);
                    // Re-initialize or disable in real-time
                    import('../lib/hardwareSOS').then(m => m.initHardwareSOS());
                  }}
                />
                <div className="w-11 h-6 bg-surface-container-high peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
          </div>
        </section>

        {/* Notificaciones y Privacidad */}
        <section>
          <h4 className="font-label-bold text-label-sm text-primary uppercase tracking-wider mb-2 px-1">Preferencias</h4>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
            <button className="w-full p-4 flex items-center justify-between hover:bg-surface-container-low transition-colors border-b border-outline-variant">
              <div className="flex items-center gap-4 text-on-surface">
                <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center">
                  <span className="material-symbols-outlined">notifications</span>
                </div>
                <div className="text-left">
                  <span className="block font-bold text-body-md">Notificaciones</span>
                  <span className="text-label-sm text-on-surface-variant">Alertas cerca de mí</span>
                </div>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
            </button>
            <button className="w-full p-4 flex items-center justify-between hover:bg-surface-container-low transition-colors">
              <div className="flex items-center gap-4 text-on-surface">
                <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center">
                  <span className="material-symbols-outlined">map</span>
                </div>
                <div className="text-left">
                  <span className="block font-bold text-body-md">Modo Fantasma</span>
                  <span className="text-label-sm text-on-surface-variant">Ocultar mi ubicación del mapa</span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" />
                <div className="w-11 h-6 bg-surface-container-high peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-secondary"></div>
              </label>
            </button>
          </div>
        </section>
        
        <button 
          onClick={handleLogout}
          className="w-full h-14 border border-error text-error font-bold rounded-2xl flex items-center justify-center gap-2 mt-8 hover:bg-error-container/20 transition-colors active:scale-95"
        >
          <span className="material-symbols-outlined">logout</span>
          CERRAR SESIÓN
        </button>
      </div>
    </main>
  );
}
