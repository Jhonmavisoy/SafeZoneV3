import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useParams, useNavigate } from 'react-router-dom';
import { Camera, CameraResultType } from '@capacitor/camera';

const QUICK_EMOJIS = ['👋', '🚨', '👍', '🙏', '👮', '🏠', '❤️', '📍'];

export default function ChatDetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isMediaLoading, setIsMediaLoading] = useState(false);

  useEffect(() => {
    fetchChatDetails();

    const channel = supabase
      .channel(`chat:${id}`)
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'messages', 
        filter: `chat_id=eq.${id}` 
      }, payload => {
        setMessages(prev => [...prev, payload.new]);
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchChatDetails = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return navigate('/auth');
      setCurrentUser(user);

      const { data: msgs } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', id)
        .order('created_at', { ascending: true });
      
      if (msgs) setMessages(msgs);

      const { data: participants } = await supabase
        .from('chat_participants')
        .select('profiles:user_id(full_name, avatar_url), user_id')
        .eq('chat_id', id);
      
      if (participants) {
        const other = participants.find(p => p.user_id !== user.id);
        if (other && other.profiles) {
          setOtherUser(other.profiles);
        }
      }
    } catch (error) {
      console.error('Error fetching chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e, customContent = null) => {
    if (e) e.preventDefault();
    const content = customContent || newMessage.trim();
    if (!content || !currentUser) return;

    if (!customContent) setNewMessage('');

    try {
      const { error } = await supabase
        .from('messages')
        .insert([{
          chat_id: id,
          sender_id: currentUser.id,
          content: content
        }]);

      if (error) throw error;
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const takePhoto = async () => {
    try {
      const image = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.Base64
      });
      
      setIsMediaLoading(true);
      // We store the image as a base64 string prefixed with 'IMG:'
      // In a real app, you'd upload to Storage and save the URL
      await handleSendMessage(null, `IMG:data:image/jpeg;base64,${image.base64String}`);
      setIsMediaLoading(false);
    } catch (err) {
      console.error('Camera error:', err);
      setIsMediaLoading(false);
    }
  };

  const addEmoji = (emoji) => {
    setNewMessage(prev => prev + emoji);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-surface">Cargando chat...</div>;

  return (
    <main className="flex flex-col h-[100dvh] max-w-2xl mx-auto bg-surface relative overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-outline-variant bg-surface-container-lowest/80 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/chat')} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container-high active:scale-90 transition-all">
            <span className="material-symbols-outlined text-on-surface-variant">arrow_back</span>
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary shadow-sm overflow-hidden">
              {otherUser?.avatar_url ? (
                <img src={otherUser.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                otherUser?.full_name?.charAt(0) || 'U'
              )}
            </div>
            <div>
              <h2 className="font-bold text-on-surface text-body-lg line-clamp-1">{otherUser?.full_name || 'Vecino'}</h2>
              <span className="text-[10px] text-success font-bold flex items-center gap-1 uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse"></span> Activo
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-1">
          <button className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container-high"><span className="material-symbols-outlined text-on-surface-variant">call</span></button>
          <button className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container-high"><span className="material-symbols-outlined text-on-surface-variant">more_vert</span></button>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-surface-container-lowest/30">
        {messages.length === 0 ? (
          <div className="text-center py-20 flex flex-col items-center gap-3">
            <div className="w-20 h-20 rounded-full bg-primary/5 flex items-center justify-center">
              <span className="material-symbols-outlined text-4xl text-primary/30">forum</span>
            </div>
            <p className="text-on-surface-variant font-medium">Inicia la conversación con {otherUser?.full_name}</p>
          </div>
        ) : (
          messages.map(msg => {
            const isMine = msg.sender_id === currentUser?.id;
            const isImage = msg.content?.startsWith('IMG:');
            const content = isImage ? msg.content.substring(4) : msg.content;

            return (
              <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'} animate-slide-up`}>
                <div className={`max-w-[80%] shadow-sm ${isMine ? 'bg-primary text-white rounded-2xl rounded-br-none' : 'bg-surface-container-high text-on-surface rounded-2xl rounded-bl-none'}`}>
                  {isImage ? (
                    <div className="p-1">
                      <img src={content} className="rounded-xl max-h-64 object-cover w-full" alt="Shared" />
                    </div>
                  ) : (
                    <div className="px-4 py-2.5">
                      <p className="text-body-md whitespace-pre-wrap">{content}</p>
                    </div>
                  )}
                  <div className={`px-3 pb-1.5 flex justify-end items-center gap-1 ${isMine ? 'text-primary-container/70' : 'text-on-surface-variant'}`}>
                    <span className="text-[9px] font-bold">
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {isMine && <span className="material-symbols-outlined text-[12px]">done_all</span>}
                  </div>
                </div>
              </div>
            );
          })
        )}
        {isMediaLoading && (
          <div className="flex justify-end">
            <div className="bg-primary/50 rounded-2xl p-4 flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span className="text-xs text-white">Enviando media...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-surface-container-lowest border-t border-outline-variant space-y-3 pb-[max(env(safe-area-inset-bottom),16px)]">
        {/* Emoji Bar */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {QUICK_EMOJIS.map(emoji => (
            <button 
              key={emoji} 
              onClick={() => addEmoji(emoji)}
              className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-lg active:scale-90 transition-all border border-outline-variant/30"
            >
              {emoji}
            </button>
          ))}
        </div>

        <div className="flex gap-2 items-end">
          <div className="flex gap-1 mb-1">
            <button onClick={takePhoto} className="w-10 h-10 rounded-full flex items-center justify-center text-primary hover:bg-primary/5 active:scale-90 transition-all">
              <span className="material-symbols-outlined">photo_camera</span>
            </button>
            <button className="w-10 h-10 rounded-full flex items-center justify-center text-primary hover:bg-primary/5 active:scale-90 transition-all">
              <span className="material-symbols-outlined">attach_file</span>
            </button>
          </div>
          
          <form onSubmit={handleSendMessage} className="flex-1 flex gap-2 items-end">
            <div className="flex-1 bg-surface-container-low rounded-2xl border border-outline-variant flex items-center">
              <textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Escribe un mensaje..."
                className="w-full bg-transparent border-none focus:ring-0 resize-none px-4 py-3 max-h-32 text-body-md"
                rows="1"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
              />
            </div>
            <button 
              type="submit" 
              disabled={!newMessage.trim()}
              className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center flex-shrink-0 disabled:opacity-50 shadow-md active:scale-90 transition-all"
            >
              <span className="material-symbols-outlined">send</span>
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

