import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { Share } from '@capacitor/share';

const getCategoryStyles = (category) => {
  switch (category?.toLowerCase()) {
    case 'seguridad': return { bg: 'bg-error-container', text: 'text-on-error-container', icon: 'local_police', badge: 'bg-error' };
    case 'tráfico': return { bg: 'bg-amber-100', text: 'text-amber-800', icon: 'traffic', badge: 'bg-amber-500' };
    case 'mascota perdida': return { bg: 'bg-tertiary-container', text: 'text-on-tertiary-container', icon: 'pets', badge: 'bg-tertiary' };
    case 'mantenimiento': return { bg: 'bg-blue-100', text: 'text-blue-800', icon: 'build', badge: 'bg-blue-500' };
    case 'evento': return { bg: 'bg-success-container', text: 'text-on-success-container', icon: 'event', badge: 'bg-success' };
    default: return { bg: 'bg-secondary-container', text: 'text-on-secondary-container', icon: 'info', badge: 'bg-secondary' };
  }
};

const NEWS_FALLBACKS = [
  'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&q=80&w=800', // News paper
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800', // Tech/Global
  'https://images.unsplash.com/photo-1585829365234-781fcdb4c8df?auto=format&fit=crop&q=80&w=800', // Local news
  'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&q=80&w=800', // Journalism
  'https://images.unsplash.com/photo-1476242484419-cfc9b47bf622?auto=format&fit=crop&q=80&w=800', // Writing
];

const getFallbackImage = (id) => {
  if (!id) return NEWS_FALLBACKS[0];
  const index = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % NEWS_FALLBACKS.length;
  return NEWS_FALLBACKS[index];
};

export default function FeedView() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('news');
  const [news, setNews] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [userLikes, setUserLikes] = useState(new Set());

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      if (user) fetchUserLikes(user.id);
    });

    fetchData();
    
    // Set up real-time subscription
    const incidentSub = supabase.channel('feed:incidents').on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, fetchData).subscribe();
    const newsSub = supabase.channel('feed:news').on('postgres_changes', { event: '*', schema: 'public', table: 'news' }, fetchData).subscribe();

    return () => {
      supabase.removeChannel(incidentSub);
      supabase.removeChannel(newsSub);
    };
  }, []);

  const fetchUserLikes = async (userId) => {
    const { data } = await supabase
      .from('incident_upvotes')
      .select('incident_id')
      .eq('user_id', userId);
    
    if (data) {
      setUserLikes(new Set(data.map(l => l.incident_id)));
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: newsData } = await supabase
        .from('news')
        .select('*, news_upvotes(count), news_comments(count)')
        .order('published_at', { ascending: false });
      
      const { data: incidentData } = await supabase
        .from('incidents')
        .select('*, profiles:user_id(full_name, avatar_url), incident_upvotes(count), incident_comments(count)')
        .order('created_at', { ascending: false });

      if (newsData) setNews(newsData);
      if (incidentData) setIncidents(incidentData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (e, id, isNews = false) => {
    e.stopPropagation();
    if (!user) return;

    const isLiked = userLikes.has(id);
    const table = isNews ? 'news_upvotes' : 'incident_upvotes';
    const field = isNews ? 'news_id' : 'incident_id';
    
    // Optimistic UI
    const newLikes = new Set(userLikes);
    if (isLiked) newLikes.delete(id);
    else newLikes.add(id);
    setUserLikes(newLikes);

    if (isLiked) {
      await supabase.from(table).delete().match({ user_id: user.id, [field]: id });
    } else {
      await supabase.from(table).insert({ user_id: user.id, [field]: id });
    }
    fetchData(); // Refresh counts
  };

  const handleShare = async (e, item) => {
    e.stopPropagation();
    try {
      await Share.share({
        title: item.title,
        text: item.description || item.summary,
        url: item.url || window.location.origin,
        dialogTitle: 'Compartir reporte de SafeZone',
      });
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  return (
    <main className="max-w-2xl mx-auto pb-24 h-full">
      {/* Search and Tabs */}
      <div className="sticky top-0 bg-surface/95 backdrop-blur-md z-20 border-b border-outline-variant">
        <div className="p-4 flex gap-3">
          <div className="flex-1 bg-surface-container-low rounded-full h-12 flex items-center px-4 gap-3 border border-outline-variant shadow-inner">
            <span className="material-symbols-outlined text-on-surface-variant">search</span>
            <input type="text" placeholder="¿Qué está pasando hoy?" className="bg-transparent border-none focus:ring-0 w-full text-body-md" />
          </div>
          <button onClick={fetchData} className="w-12 h-12 rounded-full flex items-center justify-center hover:bg-surface-container-low transition-colors active:scale-90">
            <span className="material-symbols-outlined text-primary">refresh</span>
          </button>
        </div>
        
        <div className="flex px-4">
          <button 
            onClick={() => setActiveTab('news')}
            className={`flex-1 py-3 font-label-bold text-label-bold border-b-2 transition-all ${activeTab === 'news' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'}`}
          >
            NOTICIAS
          </button>
          <button 
            onClick={() => setActiveTab('incidents')}
            className={`flex-1 py-3 font-label-bold text-label-bold border-b-2 transition-all ${activeTab === 'incidents' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'}`}
          >
            COMUNIDAD
          </button>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {activeTab === 'news' ? (
          news.map((item) => (
            <article 
              key={item.id} 
              className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer group"
              onClick={() => window.open(item.url, '_blank')}
            >
              <div className="p-4 flex gap-3 items-center">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                  {item.source.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-on-surface flex items-center gap-2">
                    {item.source}
                    <span className="material-symbols-outlined text-[16px] text-blue-500" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                  </h3>
                  <p className="text-label-sm text-on-surface-variant">
                    {new Date(item.published_at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>

              <div className="px-4 pb-3">
                <p className="text-body-md text-on-surface leading-snug font-medium">
                  {item.title}
                </p>
              </div>

              <div className="aspect-video w-full bg-surface-container-high overflow-hidden relative group">
                {item.image_url && item.image_url.startsWith('http') ? (
                  <img 
                    src={item.image_url} 
                    alt={item.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = getFallbackImage(item.id);
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-surface-container-high to-surface-container-low text-on-surface-variant/30">
                    <img 
                      src={getFallbackImage(item.id)} 
                      alt="News placeholder" 
                      className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-overlay"
                    />
                    <span className="material-symbols-outlined text-7xl mb-2 opacity-50 relative z-10">newspaper</span>
                    <div className="flex items-center gap-2 px-3 py-1 bg-surface-container-lowest/50 rounded-full border border-outline-variant/30 backdrop-blur-sm relative z-10">
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em]">SafeZone News</span>
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>

              <div className="p-4 bg-surface-container-low/30 border-t border-outline-variant">
                <p className="text-body-sm text-on-surface line-clamp-2">{item.summary}</p>
              </div>

              <div className="px-4 py-2 flex items-center justify-between border-t border-outline-variant/30">
                <div className="flex gap-6">
                  <button 
                    onClick={(e) => handleLike(e, item.id, true)} 
                    className={`flex items-center gap-1.5 transition-colors ${userLikes.has(item.id) ? 'text-primary' : 'text-on-surface-variant'}`}
                  >
                    <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: userLikes.has(item.id) ? "'FILL' 1" : "''" }}>
                      thumb_up
                    </span>
                    <span className="text-label-sm font-bold uppercase tracking-wider">
                      {item.news_upvotes?.[0]?.count || 0}
                    </span>
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/news/${item.id}/comments`);
                    }} 
                    className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[22px]">chat_bubble</span>
                    <span className="text-label-sm font-bold uppercase tracking-wider">
                      {item.news_comments?.[0]?.count || 0}
                    </span>
                  </button>
                </div>
                <button onClick={(e) => handleShare(e, item)} className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors">
                  <span className="material-symbols-outlined text-[22px]">share</span>
                </button>
              </div>
            </article>
          ))
        ) : (
          incidents.map((incident) => (
            <article 
              key={incident.id} 
              className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer"
              onClick={() => navigate(`/incident/${incident.id}`)}
            >
              <div className="p-4 flex gap-3 items-center">
                <div className={`w-10 h-10 rounded-full ${getCategoryStyles(incident.category).bg} ${getCategoryStyles(incident.category).text} flex items-center justify-center font-bold`}>
                  <span className="material-symbols-outlined">{getCategoryStyles(incident.category).icon}</span>
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-on-surface">{incident.profiles?.full_name || 'Vecino'}</h4>
                  <p className="text-label-sm text-on-surface-variant">
                    {new Date(incident.created_at).toLocaleString([], { hour: '2-digit', minute: '2-digit' })} • {incident.category}
                  </p>
                </div>
              </div>
              
              <div className="px-4 pb-3 space-y-2">
                <h3 className="font-bold text-on-surface text-body-lg">{incident.title}</h3>
                <p className="text-body-md text-on-surface-variant line-clamp-3">{incident.description}</p>
              </div>

              {incident.image_url && (
                <div className="aspect-video w-full bg-surface-container-high mb-3">
                  <img src={incident.image_url} alt={incident.title} className="w-full h-full object-cover" />
                </div>
              )}

              <div className="px-4 py-2 flex items-center justify-between border-t border-outline-variant/30">
                <div className="flex gap-6">
                  <button 
                    onClick={(e) => handleLike(e, incident.id)} 
                    className={`flex items-center gap-1.5 transition-colors ${userLikes.has(incident.id) ? 'text-primary' : 'text-on-surface-variant'}`}
                  >
                    <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: userLikes.has(incident.id) ? "'FILL' 1" : "''" }}>
                      favorite
                    </span>
                    <span className="text-label-sm font-bold">{incident.incident_upvotes?.[0]?.count || 0}</span>
                  </button>
                  <button onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors">
                    <span className="material-symbols-outlined text-[22px]">chat_bubble</span>
                    <span className="text-label-sm font-bold">Comentar</span>
                  </button>
                </div>
                <button onClick={(e) => handleShare(e, incident)} className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors">
                  <span className="material-symbols-outlined text-[22px]">share</span>
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </main>
  );
}

