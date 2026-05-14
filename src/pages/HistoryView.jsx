import { useState } from 'react';

export default function HistoryView() {
  const [historyItems] = useState([
    {
      id: 1,
      type: 'SOS',
      date: 'Ayer, 14:30',
      location: 'Parque Ayora, Tulcán',
      status: 'Resuelto',
      details: 'Alerta cancelada después de 5 minutos.'
    },
    {
      id: 2,
      type: 'Reporte',
      date: '15 Oct 2023',
      location: 'Av. Veintimilla',
      status: 'Publicado',
      details: 'Reporte de mascota perdida.'
    },
    {
      id: 3,
      type: 'SOS',
      date: '02 Sep 2023',
      location: 'Calle Bolívar',
      status: 'Resuelto',
      details: 'Asistencia solicitada. Policía acudió al lugar.'
    }
  ]);

  const handleItemClick = (id) => {
    alert(`Viendo detalles del historial #${id}`);
  };

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 space-y-4 pb-24">
      <h2 className="text-headline-md font-headline-md text-primary font-bold">Historial de Alertas</h2>
      
      <div className="space-y-4">
        {historyItems.map(item => (
          <div 
            key={item.id}
            onClick={() => handleItemClick(item.id)}
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer flex flex-col gap-2"
          >
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-lg ${item.type === 'SOS' ? 'bg-error-container text-on-error-container' : 'bg-primary-container text-on-primary-container'}`}>
                   <span className="material-symbols-outlined text-[20px]">
                     {item.type === 'SOS' ? 'emergency' : 'campaign'}
                   </span>
                </div>
                <div>
                  <h4 className="font-label-bold text-label-bold text-on-surface">Alerta {item.type}</h4>
                  <p className="text-label-sm text-on-surface-variant">{item.date}</p>
                </div>
              </div>
              <span className={`px-2 py-1 rounded text-label-sm font-label-bold ${item.status === 'Resuelto' ? 'bg-surface-container-high text-on-surface-variant' : 'bg-secondary-container text-on-secondary-container'}`}>
                {item.status}
              </span>
            </div>
            
            <div className="mt-2 pl-12 border-l-2 border-surface-container-high ml-4 space-y-1">
              <p className="text-body-sm text-on-surface flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px] text-on-surface-variant">location_on</span>
                {item.location}
              </p>
              <p className="text-body-sm text-on-surface-variant italic">"{item.details}"</p>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
