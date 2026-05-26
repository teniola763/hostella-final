import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/lib/theme';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Send, MessageCircle, Search, Check, CheckCheck, Loader2 } from 'lucide-react';
interface Conversation {
  userId: string;
  full_name: string;
  avatar_url?: string;
  gender?: string;
  last_message: string;
  last_at: string;
  unread: number;
}
interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  read: boolean;
}
export default function MessagesPage() {
  const { user } = useAuth();
  const t = useThemeTokens();
  const [searchParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingConv, setLoadingConv] = useState(true);
  const [loadingMsg, setLoadingMsg] = useState(false);
  const [search, setSearch] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
// ── Load conversations ─────────────────────────────
  const fetchConversations = async () => {
    if (!user) return;
    setLoadingConv(true);
    try {
      // ⚡ Fire messages + matches queries in parallel
      const [msgsRes, matchesRes] = await Promise.all([
        supabase.from('messages').select('*')
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
          .order('created_at', { ascending: false }).limit(500),
        supabase.from('matches').select('matched_user_id')
          .eq('user_id', user.id).eq('mutual_match', true).limit(50),
      ]);

      if (msgsRes.error) console.error('Messages fetch error:', msgsRes.error);
      const msgs = msgsRes.data;
      const matches = matchesRes.data;

      const partners = new Map<string, { last: Message; unread: number }>();
      for (const m of (msgs as Message[] || [])) {
        const partnerId = m.sender_id === user.id ? m.receiver_id : m.sender_id;
        const existing = partners.get(partnerId);
        if (!existing) {
          partners.set(partnerId, {
            last: m,
            unread: m.receiver_id === user.id && !m.read ? 1 : 0,
          });
        } else {
          if (m.receiver_id === user.id && !m.read) existing.unread++;
        }
      }
      const partnerIds = new Set<string>([
        ...Array.from(partners.keys()),
        ...((matches || []) as any[]).map(m => m.matched_user_id),
      ]);
      if (partnerIds.size === 0) {
        setConversations([]);
        setLoadingConv(false);
        return;
      }
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, gender')
        .in('id', Array.from(partnerIds));
      const convs: Conversation[] = (profiles || []).map((p: any) => {
        const info = partners.get(p.id);
        return {
          userId: p.id,
          full_name: p.full_name,
          avatar_url: p.avatar_url,
          gender: p.gender,
          last_message: info?.last.content || '',
          last_at: info?.last.created_at || '',
          unread: info?.unread || 0,
        };
      }).sort((a, b) => (b.last_at || '').localeCompare(a.last_at || ''));
      setConversations(convs);
      const targetUserId = searchParams.get('user');
      if (targetUserId && !selected) {
        const c = convs.find(c => c.userId === targetUserId);
        if (c) setSelected(c);
      }
    } catch (err) {
      console.error('fetchConversations error:', err);
      toast.error('Failed to load conversations');
    } finally {
      setLoadingConv(false);
    }
  };
  useEffect(() => { fetchConversations(); }, [user]);
// ── Load messages + INSTANTLY clear unread badge ────
  useEffect(() => {
    if (!selected || !user) return;
    setLoadingMsg(true);
// ⚡ INSTANT: clear unread badge for this conversation
    setConversations(prev =>
      prev.map(c =>
        c.userId === selected.userId ? { ...c, unread: 0 } : c
      )
    );
    (async () => {
      try {
        const { data } = await supabase
          .from('messages')
          .select('*')
          .or(`and(sender_id.eq.${user.id},receiver_id.eq.${selected.userId}),and(sender_id.eq.${selected.userId},receiver_id.eq.${user.id})`)
          .order('created_at', { ascending: true })
          .limit(200);
        setMessages((data as Message[]) || []);
        setLoadingMsg(false);

// 🔥 Mark messages as read in DB (fire-and-forget, doesn't block UI)
        supabase
          .from('messages')
          .update({ read: true })
          .eq('sender_id', selected.userId)
          .eq('receiver_id', user.id)
          .eq('read', false)
          .then(() => {});
      } catch (err) {
        console.error('Load messages error:', err);
        setLoadingMsg(false);
      }
    })();
  }, [selected, user]);
// ── Real-time subscription ────────────────────────
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('messages-realtime-' + user.id)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
        filter: `receiver_id=eq.${user.id}`,
      }, (payload: any) => {
        const newMsg = payload.new as Message;
// If we're viewing this conversation, append AND auto-mark as read
        if (selected && newMsg.sender_id === selected.userId) {
          setMessages(prev => [...prev, newMsg]);
// Mark this incoming message as read since we're viewing it
          supabase.from('messages').update({ read: true }).eq('id', newMsg.id);
        } else {
// Not viewing → update conversation unread counter locally
          setConversations(prev =>
            prev.map(c =>
              c.userId === newMsg.sender_id
                ? { ...c, unread: c.unread + 1, last_message: newMsg.content, last_at: newMsg.created_at }
                : c
            )
          );
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, selected]);
// ── Auto-scroll to bottom ─────────────────────────
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);
// ── Send message ──────────────────────────────────
  const handleSend = async () => {
    if (!input.trim() || !user || !selected || sending) return;
    const text = input.trim();
    setInput('');
    setSending(true);
    const tempMsg: Message = {
      id: 'temp-' + Date.now(),
      sender_id: user.id,
      receiver_id: selected.userId,
      content: text,
      created_at: new Date().toISOString(),
      read: false,
    };
    setMessages(prev => [...prev, tempMsg]);
    const { data, error } = await supabase
      .from('messages')
      .insert({
        sender_id: user.id,
        receiver_id: selected.userId,
        content: text,
      })
      .select()
      .single();
    setSending(false);
    if (error) {
      console.error('Send error:', error);
      setMessages(prev => prev.filter(m => m.id !== tempMsg.id));
      setInput(text);
      toast.error('Failed to send. Try again.');
      return;
    }
    setMessages(prev => prev.map(m => m.id === tempMsg.id ? (data as Message) : m));
// Update conversation preview (last_message) locally - faster than refetch
    setConversations(prev =>
      prev.map(c =>
        c.userId === selected.userId
          ? { ...c, last_message: text, last_at: new Date().toISOString() }
          : c
      )
    );
    setTimeout(() => inputRef.current?.focus(), 50);
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (input.trim() && !sending) handleSend();
    }
  };
  const filteredConvs = conversations.filter(c =>
    !search || c.full_name?.toLowerCase().includes(search.toLowerCase())
  );
  return (
<div style={{
      display: 'flex', height: 'calc(100vh - 64px)',
      background: t.pageBg, overflow: 'hidden',
    }}>
      {/* ── CONVERSATIONS SIDEBAR ─────────────────── */}
<div style={{
        width: 320, flexShrink: 0,
        background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(20px)',
        borderRight: `1px solid ${t.border}`,
        display: 'flex', flexDirection: 'column',
      }}>
<div style={{ padding: '20px 20px 12px' }}>
<h1 style={{
            fontFamily: '"Playfair Display",serif', fontSize: 22, fontWeight: 800,
            color: t.textPrimary, marginBottom: 12,
          }}>Messages</h1>
<div style={{ position: 'relative' }}>
<Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: t.textMuted }} />
<input
              placeholder="Search..."
              value={search} onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%', padding: '9px 12px 9px 34px',
                borderRadius: 12, border: `1px solid ${t.border}`,
                fontSize: 13, background: 'white', outline: 'none',
              }}
/>
</div>
</div>
<div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 12px' }}>
          {loadingConv ? (
<div style={{ padding: 24, textAlign: 'center', color: t.textMuted, fontSize: 13 }}>
<Loader2 size={20} className="animate-spin" style={{ margin: '0 auto 8px', display: 'block' }} />
              Loading conversations...
</div>
          ) : filteredConvs.length === 0 ? (
<div style={{ padding: 32, textAlign: 'center', color: t.textMuted }}>
<MessageCircle size={28} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
<p style={{ fontSize: 13 }}>No conversations yet</p>
<p style={{ fontSize: 11, marginTop: 4 }}>Match with someone to chat</p>
</div>
          ) : (
            filteredConvs.map(c => (
<button key={c.userId} onClick={() => setSelected(c)} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                padding: '12px', borderRadius: 12, border: 'none',
                background: selected?.userId === c.userId ? t.primaryBg : 'transparent',
                cursor: 'pointer', textAlign: 'left', marginBottom: 2,
                transition: 'background 0.15s',
              }}
                onMouseEnter={e => { if (selected?.userId !== c.userId) (e.currentTarget as HTMLElement).style.background = t.primaryBg2; }}
                onMouseLeave={e => { if (selected?.userId !== c.userId) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
>
<div style={{
                  width: 42, height: 42, borderRadius: '50%',
                  background: c.avatar_url ? `url(${c.avatar_url}) center/cover` :
                    c.gender === 'male' ? 'linear-gradient(135deg,#3b82f6,#60a5fa)' : 'linear-gradient(135deg,#ec4899,#f472b6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', fontSize: 14, fontWeight: 700, flexShrink: 0,
                }}>
                  {!c.avatar_url && (c.full_name?.[0] || '?')}
</div>
<div style={{ flex: 1, minWidth: 0 }}>
<div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                  }}>
<div style={{
                      fontSize: 13, fontWeight: 700, color: t.textPrimary,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>{c.full_name}</div>
                    {c.unread > 0 && (
<div style={{
                        background: t.primary, color: 'white',
                        fontSize: 10, fontWeight: 700, borderRadius: 100,
                        minWidth: 18, height: 18, padding: '0 5px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>{c.unread}</div>
                    )}
</div>
<div style={{
                    fontSize: 11, color: t.textMuted, marginTop: 2,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {c.last_message || 'Start a conversation'}
</div>
</div>
</button>
            ))
          )}
</div>
</div>
      {/* ── CHAT AREA ──────────────────────────── */}
      {!selected ? (
<div style={{
          flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column', color: t.textMuted, padding: 40,
        }}>
<div style={{
            width: 80, height: 80, borderRadius: '50%', background: t.primaryBg,
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.primary, marginBottom: 16,
          }}>
<MessageCircle size={36} />
</div>
<h2 style={{
            fontFamily: '"Playfair Display",serif', fontSize: 22, fontWeight: 700,
            color: t.textPrimary, marginBottom: 6,
          }}>Pick a conversation</h2>
<p style={{ fontSize: 13 }}>Choose someone from the left to start chatting</p>
</div>
      ) : (
<div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* Header */}
<div style={{
            padding: '14px 24px', borderBottom: `1px solid ${t.border}`,
            background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(20px)',
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
<div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: selected.avatar_url ? `url(${selected.avatar_url}) center/cover` :
                selected.gender === 'male' ? 'linear-gradient(135deg,#3b82f6,#60a5fa)' : 'linear-gradient(135deg,#ec4899,#f472b6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontSize: 14, fontWeight: 700,
            }}>
              {!selected.avatar_url && (selected.full_name?.[0] || '?')}
</div>
<div>
<div style={{ fontWeight: 700, fontSize: 14, color: t.textPrimary }}>{selected.full_name}</div>
<div style={{ fontSize: 11, color: t.textMuted }}>Active now</div>
</div>
</div>
          {/* Messages */}
<div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {loadingMsg ? (
<div style={{ textAlign: 'center', color: t.textMuted, fontSize: 13 }}>Loading messages...</div>
            ) : messages.length === 0 ? (
<div style={{ textAlign: 'center', color: t.textMuted, marginTop: 40 }}>
<p style={{ fontSize: 13 }}>No messages yet — say hi! {t.emoji}</p>
</div>
            ) : (
              messages.map(m => {
                const isMe = m.sender_id === user!.id;
                const isTemp = m.id.startsWith('temp-');
                return (
<div key={m.id} style={{
                    display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start',
                  }}>
<div style={{
                      maxWidth: '65%', padding: '10px 14px', borderRadius: 18,
                      background: isMe ? t.buttonGrad : 'white',
                      color: isMe ? 'white' : t.textPrimary,
                      fontSize: 14, lineHeight: 1.4,
                      border: isMe ? 'none' : `1px solid ${t.border}`,
                      opacity: isTemp ? 0.6 : 1,
                      boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                      borderBottomRightRadius: isMe ? 6 : 18,
                      borderBottomLeftRadius: isMe ? 18 : 6,
                    }}>
                      {m.content}
<div style={{
                        fontSize: 10, opacity: 0.7, marginTop: 4, textAlign: 'right',
                        display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end',
                      }}>
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {isMe && !isTemp && (m.read ? <CheckCheck size={11} /> : <Check size={11} />)}
</div>
</div>
</div>
                );
              })
            )}
</div>
          {/* Input */}
<div style={{
            padding: '14px 20px', borderTop: `1px solid ${t.border}`,
            background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(20px)',
            display: 'flex', gap: 10, alignItems: 'center',
          }}>
<input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              autoFocus
              style={{
                flex: 1, padding: '12px 16px', borderRadius: 100,
                border: `1px solid ${t.border}`, fontSize: 14,
                background: 'white', outline: 'none',
              }}
/>
<button
              type="button"
              onClick={handleSend}
              disabled={!input.trim() || sending}
              style={{
                width: 44, height: 44, borderRadius: '50%', border: 'none',
                background: input.trim() && !sending ? t.buttonGrad : 'rgba(0,0,0,0.08)',
                color: 'white', cursor: input.trim() && !sending ? 'pointer' : 'not-allowed',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: input.trim() ? `0 4px 12px ${t.shadow}` : 'none',
                transition: 'all 0.15s',
              }}
>
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
</button>
</div>
</div>
      )}
<style>{`
        .animate-spin { animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
</div>
  );
}