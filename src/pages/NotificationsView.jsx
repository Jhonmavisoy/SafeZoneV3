import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function NotificationsView() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();

    // Subscribe to new notifications
    const sub = supabase.channel('public:notifications').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, payload => {
      setNotifications(prev => [payload.new, ...prev]);
    }).subscribe();

    return () => supabase.removeChannel(sub);
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setNotifications(data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
      setNotifications(prev => 
        prev.map(notif => notif.id === id ? { ...notif, is_read: true } : notif)
      );
    } catch (error) {
      console.error(error);
    }
  };

  const markAllRead = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id);
    setNotifications(prev => prev.map(n => ({...n, is_read: true})));
  };

  const getIconClass = (category) => {
    if (category === 'sos' || category === 'danger') return 'bg-error-container text-on-error-container';
    if (category === 'info') return 'bg-secondary-container text-on-secondary-container';
    return 'bg-surface-container-high text-on-surface-variant';
  };

  const getIconName = (category) => {
    if (category === 'sos') return 'warning';
    if (category === 'danger') return 'report_problem';
    if (category === 'info') return 'info';
    return 'notifications';
  };

  if (loading) return <div className="text-center py-20">Cargando notificaciones...</div>;

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <h2 className="text-headline-md font-headline-md text-primary font-bold">Notificaciones</h2>
        <button 
          onClick={markAllRead}
          className="text-label-sm font-label-bold text-primary hover:underline"
        >
          Marcar todas como leídas
        </button>
      </div>
      
      <div className="space-y-3">
        {notifications.map(notif => (
          <div 
            key={notif.id}
            onClick={() => markAsRead(notif.id)}
            className={`bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex gap-4 items-start shadow-sm hover:bg-surface-container-low transition-all cursor-pointer ${notif.is_read ? 'opacity-60' : 'opacity-100 ring-1 ring-primary/20'}`}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${getIconClass(notif.category)}`}>
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>{getIconName(notif.category)}</span>
            </div>
            <div className="flex-1">
              <h4 className={`font-label-bold text-label-bold ${notif.is_read ? 'text-on-surface-variant' : 'text-on-surface'}`}>{notif.title}</h4>
              <p className="text-body-md text-on-surface-variant leading-tight mt-1">{notif.body}</p>
              <span className={`text-label-sm mt-2 block ${notif.is_read ? 'text-on-surface-variant' : 'text-primary'}`}>
                {new Date(notif.created_at).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}
              </span>
            </div>
            {!notif.is_read && (
              <div className="w-3 h-3 rounded-full bg-primary mt-2"></div>
            )}
          </div>
        ))}

        {notifications.length === 0 && (
          <div className="text-center py-20 opacity-50">
            <span className="material-symbols-outlined text-[64px] mb-4 text-primary">notifications_off</span>
            <p className="font-bold text-on-surface">No tienes notificaciones</p>
            <p className="text-label-md">Te avisaremos cuando algo pase cerca de ti</p>
          </div>
        )}
      </div>
    </main>
  );
}
