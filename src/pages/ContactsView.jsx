import { useNavigate } from 'react-router-dom';

export default function ContactsView() {
  const navigate = useNavigate();

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 space-y-6 pb-24">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center hover:bg-surface-variant transition-colors">
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h2 className="text-headline-md font-headline-md text-primary font-bold">Contactos de Emergencia</h2>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 text-center space-y-4 shadow-sm">
        <span className="material-symbols-outlined text-6xl text-primary/50">group_add</span>
        <h3 className="font-bold text-headline-sm">Añade tus contactos</h3>
        <p className="text-body-md text-on-surface-variant">
          Las personas que añadas aquí recibirán una notificación inmediata con tu ubicación exacta cuando actives el botón SOS.
        </p>
        <button className="h-12 px-6 bg-primary text-white rounded-xl font-bold shadow-md active:scale-95 transition-transform flex items-center justify-center gap-2 mx-auto">
          <span className="material-symbols-outlined">add</span>
          Añadir Contacto
        </button>
      </div>
    </main>
  );
}
