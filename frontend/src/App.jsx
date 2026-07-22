import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';
import Layout from './components/Layout';

// Import Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import EventManagement from './pages/EventManagement';
import EventPlanning from './pages/EventPlanning';
import BudgetManagement from './pages/BudgetManagement';
import ExpenseManagement from './pages/ExpenseManagement';
import VendorManagement from './pages/VendorManagement';
import TaskManagement from './pages/TaskManagement';
import TimelineModule from './pages/TimelineModule';
import DocumentManagement from './pages/DocumentManagement';
import MessagingModule from './pages/MessagingModule';
import InvoiceManagement from './pages/InvoiceManagement';
import ReportsModule from './pages/ReportsModule';
import AnalyticsModule from './pages/AnalyticsModule';
import SettingsModule from './pages/SettingsModule';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-slate-900">
        <div className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Layout>{children}</Layout>;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <SocketProvider>
          <NotificationProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Protected Routes */}
              <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/events" element={<ProtectedRoute><EventManagement /></ProtectedRoute>} />
              <Route path="/planning" element={<ProtectedRoute><EventPlanning /></ProtectedRoute>} />
              <Route path="/budgets" element={<ProtectedRoute><BudgetManagement /></ProtectedRoute>} />
              <Route path="/expenses" element={<ProtectedRoute><ExpenseManagement /></ProtectedRoute>} />
              <Route path="/vendors" element={<ProtectedRoute><VendorManagement /></ProtectedRoute>} />
              <Route path="/tasks" element={<ProtectedRoute><TaskManagement /></ProtectedRoute>} />
              <Route path="/timeline" element={<ProtectedRoute><TimelineModule /></ProtectedRoute>} />
              <Route path="/documents" element={<ProtectedRoute><DocumentManagement /></ProtectedRoute>} />
              <Route path="/messages" element={<ProtectedRoute><MessagingModule /></ProtectedRoute>} />
              <Route path="/invoices" element={<ProtectedRoute><InvoiceManagement /></ProtectedRoute>} />
              <Route path="/reports" element={<ProtectedRoute><ReportsModule /></ProtectedRoute>} />
              <Route path="/analytics" element={<ProtectedRoute><AnalyticsModule /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><SettingsModule /></ProtectedRoute>} />

              {/* Redirect any other path to home */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </NotificationProvider>
        </SocketProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
