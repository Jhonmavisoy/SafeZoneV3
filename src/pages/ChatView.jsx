import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

export default function ChatView() {
  const navigate = useNavigate();
  const [chats, setChats] = useState([]);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showUserSearch, setShowUserSearch] = useState(false);

  useEffect(() => {
    fetchChats();
  }, []);

  const fetchChats = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('chats')
        .select(`
          *,
          participants:chat_participants(
            user_id,
            profiles:user_id(full_name, avatar_url)
          ),
          messages:messages(content, created_at, sender_id)
        `)
        .order('created_at', { ascending: false });

      if (data) {
        // Filter participants to find the "other" person
        const formattedChats = data.map(chat => {
          const otherParticipant = chat.participants.find(p => p.user_id !== user.id);
          const lastMessage = chat.messages?.[chat.messages.length - 1];
          return {
            ...chat,
            otherUser: otherParticipant?.profiles || { full_name: 'Chat Grupal' },
            lastMessage: lastMessage?.content || 'No hay mensajes aún',
            time: lastMessage ? new Date(lastMessage.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
          };
        });
        setChats(formattedChats);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const searchUsers = async (query) => {
    setSearchQuery(query);
    if (query.length < 3) {
      setUsers([]);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .ilike('full_name', `%${query}%`)
      .neq('id', user.id)
      .limit(5);
    
    if (data) setUsers(data);
  };

  const startChat = async (otherUser) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Verificar si ya existe un chat directo entre estos dos usuarios
      const { data: existingParticipants } = await supabase
        .from('chat_participants')
        .select('chat_id')
        .eq('user_id', user.id);
      
      const myChatIds = existingParticipants?.map(p => p.chat_id) || [];
      
      if (myChatIds.length > 0) {
        const { data: commonChat } = await supabase
          .from('chat_participants')
          .select('chat_id')
          .in('chat_id', myChatIds)
          .eq('user_id', otherUser.id)
          .maybeSingle();
        
        if (commonChat) {
          setShowUserSearch(false);
          navigate(`/chat/${commonChat.chat_id}`);
          return;
        }
      }
      
      // 2. Si no existe, crear uno nuevo
      const { data: chat, error: chatError } = await supabase
        .from('chats')
        .insert([{ is_group: false }])
        .select()
        .single();
      
      if (chatError) throw chatError;

      // 3. Añadir a ambos participantes
      const { error: partError } = await supabase.from('chat_participants').insert([
        { chat_id: chat.id, user_id: user.id },
        { chat_id: chat.id, user_id: otherUser.id }
      ]);

      if (partError) throw partError;

      setShowUserSearch(false);
      fetchChats();
      navigate(`/chat/${chat.id}`);
    } catch (error) {
      console.error('Error starting chat:', error);
      alert('Error al iniciar chat: ' + error.message);
    }
  };

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 space-y-6 pb-24">
      <div className="flex items-center justify-between">
        <h2 className="text-headline-md font-headline-md text-primary font-bold">Mensajes</h2>
        <button 
          onClick={() => setShowUserSearch(!showUserSearch)}
          className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center shadow-md active:scale-95 transition-transform"
        >
          <span className="material-symbols-outlined">{showUserSearch ? 'close' : 'add_comment'}</span>
        </button>
      </div>

      {showUserSearch && (
        <div className="bg-surface-container-low p-4 rounded-2xl border border-primary/20 space-y-4 animate-slide-up">
          <h4 className="font-bold text-primary text-label-sm uppercase">Iniciar nueva conversación</h4>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant">person_search</span>
            <input 
              type="text" 
              placeholder="Buscar por nombre..." 
              value={searchQuery}
              onChange={(e) => searchUsers(e.target.value)}
              className="w-full h-12 pl-10 pr-4 rounded-xl border border-outline-variant focus:ring-2 focus:ring-primary focus:outline-none bg-surface"
            />
          </div>
          <div className="space-y-2">
            {users.map(u => (
              <div 
                key={u.id} 
                onClick={() => startChat(u)}
                className="flex items-center gap-3 p-3 hover:bg-surface-container-high rounded-xl cursor-pointer transition-colors border border-outline-variant/30"
              >
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                  {u.avatar_url ? <img src={u.avatar_url} className="w-full h-full rounded-full object-cover" /> : u.full_name.charAt(0)}
                </div>
                <div className="flex-1">
                  <p className="font-bold text-on-surface">{u.full_name}</p>
                  <p className="text-label-sm text-on-surface-variant">Presiona para escribir</p>
                </div>
                <span className="material-symbols-outlined text-primary">send</span>
              </div>
            ))}
            {searchQuery.length >= 3 && users.length === 0 && (
              <p className="text-center py-4 text-label-sm text-on-surface-variant italic">No se encontraron vecinos con ese nombre</p>
            )}
          </div>
        </div>
      )}

      <div className="space-y-2">
        {chats.map(chat => (
          <div key={chat.id} onClick={() => navigate(`/chat/${chat.id}`)} className="flex items-center gap-4 p-4 bg-surface-container-lowest border border-outline-variant rounded-2xl hover:bg-surface-container-low transition-all cursor-pointer shadow-sm group">
            <div className="w-14 h-14 rounded-full overflow-hidden border border-outline-variant bg-surface-container-high flex items-center justify-center flex-shrink-0">
              {chat.otherUser?.avatar_url ? (
                <img src={chat.otherUser.avatar_url} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-primary text-2xl">person</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start mb-1">
                <h4 className="font-bold text-on-surface truncate">{chat.otherUser?.full_name || 'Vecino'}</h4>
                <span className="text-label-sm text-on-surface-variant whitespace-nowrap">{chat.time}</span>
              </div>
              <p className="text-body-md text-on-surface-variant truncate pr-4">{chat.lastMessage}</p>
            </div>
            <div className="w-2 h-2 rounded-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity"></div>
          </div>
        ))}

        {chats.length === 0 && !loading && !showUserSearch && (
          <div className="text-center py-20 opacity-50">
            <span className="material-symbols-outlined text-[64px] mb-4 text-primary">forum</span>
            <p className="font-bold text-on-surface">Tu buzón está vacío</p>
            <p className="text-label-md">Empieza una conversación con tus vecinos</p>
          </div>
        )}
      </div>
    </main>
  );
}
