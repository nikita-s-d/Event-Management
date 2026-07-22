import React, { useEffect, useState, useRef } from 'react';
import { useAuth, API_BASE_URL } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Send, User, Trash2, ArrowLeft, MessageSquare, AlertCircle } from 'lucide-react';

const MessagingModule = () => {
  const { user, api } = useAuth();
  const socket = useSocket();
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null); // contact object
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  
  // Start chat helper
  const [systemUsers, setSystemUsers] = useState([]);
  const [showNewChatDropdown, setShowNewChatDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const scrollRef = useRef(null);

  const fetchConversations = async () => {
    try {
      const res = await api.get('/messages/conversations');
      setConversations(res.data);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const fetchSystemUsers = async () => {
    try {
      const res = await api.get('/users');
      // Filter out self
      setSystemUsers(res.data.filter(u => String(u._id) !== String(user._id)));
    } catch (error) {
      console.error('Failed to load system users:', error);
    }
  };

  useEffect(() => {
    const init = async () => {
      await fetchConversations();
      await fetchSystemUsers();
      setLoading(false);
    };
    init();
  }, []);

  // Fetch history when active chat contact changes
  useEffect(() => {
    const fetchHistory = async () => {
      if (activeChat) {
        try {
          const res = await api.get(`/messages/history/${activeChat._id}`);
          setMessages(res.data);
        } catch (error) {
          console.error('Failed to load chat history:', error);
        }
      }
    };
    fetchHistory();
  }, [activeChat]);

  // Scroll to bottom when messages list grows
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Socket.io listeners
  useEffect(() => {
    if (socket) {
      const handleMessageReceive = (msg) => {
        // If message belongs to active chat, append it
        if (activeChat && (String(msg.sender._id) === String(activeChat._id) || String(msg.receiver._id) === String(activeChat._id))) {
          setMessages(prev => [...prev, msg]);
        }
        // Refetch sidebar conversations list to show last message
        fetchConversations();
      };

      const handleMessageDelete = ({ messageId }) => {
        setMessages(prev => prev.filter(m => m._id !== messageId));
        fetchConversations();
      };

      socket.on('receiveMessage', handleMessageReceive);
      socket.on('messageDeleted', handleMessageDelete);

      return () => {
        socket.off('receiveMessage', handleMessageReceive);
        socket.off('messageDeleted', handleMessageDelete);
      };
    }
  }, [socket, activeChat]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    try {
      const res = await api.post('/messages', {
        receiver: activeChat._id,
        content: newMessage.trim()
      });
      // Append message to history (socket triggers also update sender window, but we manually check or wait socket)
      // Actually, our backend sendMessage controller sends "receiveMessage" to BOTH sender and receiver, so it will append automatically!
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleDeleteMessage = async (id) => {
    if (window.confirm('Delete this message for everyone?')) {
      try {
        await api.delete(`/messages/${id}`);
      } catch (error) {
        console.error('Failed to delete message:', error);
      }
    }
  };

  const startNewChat = (contactUser) => {
    setActiveChat(contactUser);
    setShowNewChatDropdown(false);
    
    // Check if conversation already in list, if not add stub
    const exists = conversations.find(c => String(c.contact._id) === String(contactUser._id));
    if (!exists) {
      setConversations(prev => [{ contact: contactUser, lastMessage: null }, ...prev]);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[70vh]">
        <div className="w-12 h-12 border-4 border-violet-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/50 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-3 h-[75vh]">
      
      {/* Left Column: Conversations List */}
      <div className={`border-r border-slate-100 dark:border-slate-700/80 flex flex-col h-full ${activeChat ? 'hidden md:flex' : 'flex'}`}>
        
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-700/50 flex justify-between items-center bg-slate-50 dark:bg-slate-850">
          <h3 className="font-bold text-sm">Chats</h3>
          
          {/* Start New Chat dropdown */}
          <div className="relative">
            <button 
              onClick={() => setShowNewChatDropdown(!showNewChatDropdown)}
              className="bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm"
            >
              New Chat
            </button>

            {showNewChatDropdown && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl py-2 z-50 max-h-60 overflow-y-auto">
                <div className="px-3 py-1 border-b border-slate-100 dark:border-slate-700 text-[10px] font-bold text-slate-400 uppercase">Teammates</div>
                {systemUsers.map(u => (
                  <div 
                    key={u._id} 
                    onClick={() => startNewChat(u)}
                    className="px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer text-xs flex justify-between items-center"
                  >
                    <span className="font-semibold">{u.name}</span>
                    <span className="text-[9px] bg-slate-100 dark:bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded">{u.role}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Channels / Threads stream */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-700/40">
          {conversations.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400">No active chat threads. Click New Chat.</div>
          ) : (
            conversations.map((c) => (
              <div 
                key={c.contact._id}
                onClick={() => setActiveChat(c.contact)}
                className={`p-4 flex items-center gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/20 transition-all ${
                  activeChat?._id === c.contact._id ? 'bg-violet-500/5 dark:bg-violet-950/20 border-l-4 border-violet-500' : ''
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-violet-600/10 flex items-center justify-center font-bold text-violet-600 dark:text-violet-400">
                  {c.contact.profileImage ? (
                    <img src={`${API_BASE_URL}${c.contact.profileImage}`} alt="Avatar" className="w-full h-full object-cover rounded-full" />
                  ) : (
                    c.contact.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline">
                    <h4 className="text-xs font-bold truncate">{c.contact.name}</h4>
                    <span className="text-[8px] text-slate-400">
                      {c.lastMessage ? new Date(c.lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 truncate mt-0.5">
                    {c.lastMessage ? c.lastMessage.content : 'Started a new thread'}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Column: Chat Box Thread */}
      <div className={`col-span-2 flex flex-col h-full bg-slate-50 dark:bg-slate-900/10 ${!activeChat ? 'hidden md:flex' : 'flex'}`}>
        {activeChat ? (
          <div className="flex flex-col h-full justify-between">
            
            {/* Header banner */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-700/80 bg-white dark:bg-slate-800 flex items-center gap-3 shadow-sm">
              <button onClick={() => setActiveChat(null)} className="md:hidden text-slate-600 dark:text-slate-300">
                <ArrowLeft size={20} />
              </button>
              <div className="w-9 h-9 rounded-full bg-violet-600/10 flex items-center justify-center font-bold text-violet-600 dark:text-violet-400">
                {activeChat.profileImage ? (
                  <img src={`${API_BASE_URL}${activeChat.profileImage}`} alt="Avatar" className="w-full h-full object-cover rounded-full" />
                ) : (
                  activeChat.name.charAt(0).toUpperCase()
                )}
              </div>
              <div>
                <h4 className="text-xs font-bold">{activeChat.name}</h4>
                <span className="text-[9px] bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400 font-semibold">{activeChat.role}</span>
              </div>
            </div>

            {/* Message History streams */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg) => {
                const isSelf = String(msg.sender._id || msg.sender) === String(user._id);
                return (
                  <div key={msg._id} className={`flex ${isSelf ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] rounded-2xl p-3 shadow-sm relative group text-xs ${
                      isSelf 
                        ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white rounded-tr-none' 
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none border border-slate-100 dark:border-slate-700/30'
                    }`}>
                      <p>{msg.content}</p>
                      
                      <div className="flex justify-between items-center gap-4 mt-1.5 text-[8px] opacity-70">
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        
                        {/* Delete message option */}
                        {isSelf && (
                          <button 
                            onClick={() => handleDeleteMessage(msg._id)}
                            className="text-red-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity ml-2"
                            title="Delete message"
                          >
                            <Trash2 size={10} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Input textbox card */}
            <form onSubmit={handleSendMessage} className="p-4 bg-white dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 flex gap-2">
              <input 
                type="text" 
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message here..."
                className="flex-1 bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs text-slate-800 dark:text-slate-100"
              />
              <button 
                type="submit"
                className="bg-violet-600 hover:bg-violet-500 text-white p-2.5 rounded-xl transition-all shadow-md shadow-violet-500/10"
              >
                <Send size={16} />
              </button>
            </form>

          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-center text-xs p-6">
            <MessageSquare size={36} className="text-slate-300 mb-2" />
            <h3>Select a conversation thread or start a new chat with manager, vendor, or client.</h3>
          </div>
        )}
      </div>

    </div>
  );
};

export default MessagingModule;
