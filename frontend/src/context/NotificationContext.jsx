import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState(null);
  const { user, api } = useAuth();
  const socket = useSocket();

  const fetchNotifications = async () => {
    if (user) {
      try {
        const response = await api.get('/notifications');
        setNotifications(response.data);
      } catch (error) {
        console.error('Failed to load notifications:', error);
      }
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [user]);

  useEffect(() => {
    if (socket) {
      const handleNotif = (notif) => {
        setNotifications(prev => [notif, ...prev]);
        setToast({
          id: notif._id,
          title: notif.title,
          message: notif.message
        });
        // Clear toast after 5 seconds
        setTimeout(() => setToast(null), 5000);
      };

      socket.on('notification', handleNotif);

      return () => {
        socket.off('notification', handleNotif);
      };
    }
  }, [socket]);

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (error) {
      console.error('Failed to mark read:', error);
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('Failed to mark all read:', error);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead, markAllRead, deleteNotification, toast, setToast }}>
      {children}
      {/* Visual slide-in Toast for Live Alerts */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-2xl p-4 border border-violet-500/30 transform transition-all duration-300 animate-bounce">
          <div className="flex justify-between items-start">
            <div>
              <h4 className="font-bold text-sm">{toast.title}</h4>
              <p className="text-xs text-violet-100 mt-1">{toast.message}</p>
            </div>
            <button onClick={() => setToast(null)} className="text-white hover:text-violet-200 ml-4 font-bold text-lg leading-none">
              &times;
            </button>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
