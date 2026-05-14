import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { initHardwareSOS } from './lib/hardwareSOS';
import { App as CapApp } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';

import Layout from './components/Layout';
import SOSView from './pages/SOSView';
import FeedView from './pages/FeedView';
import MapView from './pages/MapView';
import ReportView from './pages/ReportView';
import NotificationsView from './pages/NotificationsView';
import SettingsView from './pages/SettingsView';
import ChatView from './pages/ChatView';
import AuthView from './pages/AuthView';
import IncidentDetailView from './pages/IncidentDetailView';
import ContactsView from './pages/ContactsView';
import ChatDetailView from './pages/ChatDetailView';

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
      initHardwareSOS();
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    // Handle deep links
    CapApp.addListener('appUrlOpen', async ({ url }) => {
      if (url.includes('#access_token=')) {
        const fragment = url.split('#')[1];
        if (fragment) {
          const params = new URLSearchParams(fragment);
          const accessToken = params.get('access_token');
          const refreshToken = params.get('refresh_token');
          if (accessToken && refreshToken) {
            await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
          }
        }
      }
    });

    // Request Notification Permissions
    LocalNotifications.requestPermissions();

    return () => {
      subscription.unsubscribe();
      CapApp.removeAllListeners();
    };
  }, []);

  useEffect(() => {
    if (session?.user) {
      ensureProfile(session.user);
      
      const channelId = `user-notifications:${session.user.id}`;
      const channel = supabase
        .channel(channelId)
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'notifications',
          filter: `user_id=eq.${session.user.id}`
        }, async (payload) => {
          const { title, body } = payload.new;
          await LocalNotifications.schedule({
            notifications: [
              {
                title: title,
                body: body,
                id: Math.floor(Math.random() * 10000),
                schedule: { at: new Date(Date.now() + 100) },
                sound: 'default',
              }
            ]
          });
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [session]);

  const ensureProfile = async (user) => {
    const { data } = await supabase.from('profiles').select('id').eq('id', user.id).single();
    if (!data) {
      await supabase.from('profiles').upsert([{ id: user.id, full_name: user.user_metadata?.full_name || 'Usuario' }]);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-surface">Cargando SafeZone...</div>;
  }

  if (!session) {
    return <AuthView onAuthSuccess={() => {}} />;
  }

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/sos" replace />} />
        <Route path="sos" element={<SOSView />} />
        <Route path="feed" element={<FeedView />} />
        <Route path="map" element={<MapView />} />
        <Route path="report" element={<ReportView />} />
        <Route path="history" element={<NotificationsView />} />
        <Route path="settings" element={<SettingsView />} />
        <Route path="chat" element={<ChatView />} />
        <Route path="incident/:id" element={<IncidentDetailView />} />
        <Route path="contacts" element={<ContactsView />} />
      </Route>
      <Route path="chat/:id" element={<ChatDetailView />} />
    </Routes>
  );
}

export default App;

