import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Capacitor } from '@capacitor/core';

export default function AuthView({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            data: { full_name: fullName }
          }
        });
        if (error) throw error;
        
        if (data.user) {
          await supabase.from('profiles').upsert([
            { id: data.user.id, full_name: fullName || 'Usuario' }
          ]);
        }
      }
      onAuthSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider) => {
    setLoading(true);
    setError(null);
    try {
      // If on port 5173, we are in Vite Dev. Otherwise, we assume we are in the built APK.
      const isViteDev = window.location.port === '5173';
      const redirectTo = isViteDev ? window.location.origin : 'com.safezone.tulcan://login-callback';
      
      console.log('Redirecting to:', redirectTo);
      // alert('Redirecting to: ' + redirectTo); // Debug alert

      const { error } = await supabase.auth.signInWithOAuth({
        provider: provider,
        options: {
          redirectTo: redirectTo
        }
      });
      if (error) throw error;
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-2xl p-8 shadow-lg">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-primary text-[32px]">shield_person</span>
          </div>
          <h1 className="text-headline-md font-headline-md text-primary font-bold">SafeZone</h1>
          <p className="text-body-md text-on-surface-variant mt-2">
            {isLogin ? 'Inicia sesión en tu comunidad' : 'Únete a la red de seguridad'}
          </p>
        </div>

        {error && (
          <div className="bg-error-container text-on-error-container p-3 rounded-xl text-body-sm mb-4 border border-error/20">
            {error}
          </div>
        )}

        <div className="space-y-3 mb-6">
          <button 
            onClick={() => handleSocialLogin('google')}
            className="w-full h-12 border border-outline-variant rounded-xl flex items-center justify-center gap-3 hover:bg-surface-container-low transition-colors font-label-bold text-label-bold text-on-surface"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
            Continuar con Google
          </button>
          <button 
            onClick={() => handleSocialLogin('facebook')}
            className="w-full h-12 bg-[#1877F2] text-white rounded-xl flex items-center justify-center gap-3 hover:opacity-90 transition-opacity font-label-bold text-label-bold"
          >
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
            </svg>
            Continuar con Facebook
          </button>
        </div>

        <div className="relative flex items-center gap-4 mb-6">
          <div className="flex-1 h-[1px] bg-outline-variant"></div>
          <span className="text-label-sm text-on-surface-variant font-label-bold">O CON TU CORREO</span>
          <div className="flex-1 h-[1px] bg-outline-variant"></div>
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-label-bold font-label-bold text-on-surface-variant mb-1">Nombre Completo</label>
              <input 
                type="text" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-12 px-4 rounded-xl bg-surface-container-low border border-outline-variant focus:ring-2 focus:ring-primary focus:outline-none" 
                placeholder="Ej. Juan Pérez"
              />
            </div>
          )}
          
          <div>
            <label className="block text-label-bold font-label-bold text-on-surface-variant mb-1">Correo Electrónico</label>
            <input 
              type="email" 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 px-4 rounded-xl bg-surface-container-low border border-outline-variant focus:ring-2 focus:ring-primary focus:outline-none" 
              placeholder="tu@correo.com"
            />
          </div>

          <div>
            <label className="block text-label-bold font-label-bold text-on-surface-variant mb-1">Contraseña</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-12 px-4 rounded-xl bg-surface-container-low border border-outline-variant focus:ring-2 focus:ring-primary focus:outline-none" 
              placeholder="••••••••"
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full h-14 bg-primary text-white font-label-bold text-label-bold rounded-xl flex items-center justify-center shadow-md hover:bg-surface-tint transition-colors mt-6 active:scale-95 disabled:opacity-70"
          >
            {loading ? 'Cargando...' : (isLogin ? 'INICIAR SESIÓN' : 'CREAR CUENTA')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-label-md text-primary font-label-bold hover:underline"
          >
            {isLogin ? '¿No tienes cuenta? Regístrate aquí' : '¿Ya tienes cuenta? Inicia sesión'}
          </button>
        </div>
      </div>
    </main>
  );
}
