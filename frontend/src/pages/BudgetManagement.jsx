import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Plus, Edit2, Trash2, DollarSign, PieChart, Info, X } from 'lucide-react';
import { useForm } from 'react-hook-form';

const BudgetManagement = () => {
  const { api } = useAuth();
  const socket = useSocket();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [budgetItems, setBudgetItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editItemId, setEditItemId] = useState(null);
  const { register, handleSubmit, reset, setValue } = useForm();

  const fetchEvents = async () => {
    try {
      const res = await api.get('/events');
      setEvents(res.data);
      if (res.data.length > 0) {
        setSelectedEventId(res.data[0]._id);
      }
    } catch (error) {
      console.error('Failed to load events for budget:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBudgetData = async () => {
    if (!selectedEventId) return;
    try {
      const [itemsRes, summaryRes] = await Promise.all([
        api.get(`/budgets/event/${selectedEventId}`),
        api.get(`/budgets/summary/${selectedEventId}`)
      ]);
      setBudgetItems(itemsRes.data);
      setSummary(summaryRes.data);
    } catch (error) {
      console.error('Failed to fetch budget details:', error);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    fetchBudgetData();
  }, [selectedEventId]);

  // Socket.io Real-time update triggers
  useEffect(() => {
    if (socket && selectedEventId) {
      const handleUpdate = ({ eventId }) => {
        if (String(eventId) === String(selectedEventId)) {
          console.log('Live budget update triggered!');
          fetchBudgetData();
        }
      };

      socket.on('budgetUpdate', handleUpdate);
      return () => {
        socket.off('budgetUpdate', handleUpdate);
      };
    }
  }, [socket, selectedEventId]);

  const handleSaveItem = async (data) => {
    try {
      const payload = { ...data, event: selectedEventId };
      if (isEditing) {
        await api.put(`/budgets/${editItemId}`, payload);
      } else {
        await api.post('/budgets', payload);
      }
      reset();
      setShowAddModal(false);
      setIsEditing(false);
      setEditItemId(null);
      fetchBudgetData();
    } catch (error) {
      console.error('Failed to save budget item:', error);
    }
  };

  const handleEditClick = (item) => {
    setIsEditing(true);
    setEditItemId(item._id);
    setValue('category', item.category);
    setValue('description', item.description);
    setValue('estimatedCost', item.estimatedCost);
    setShowAddModal(true);
  };

  const handleDeleteClick = async (id) => {
    if (window.confirm('Remove this estimated budget item?')) {
      try {
        await api.delete(`/budgets/${id}`);
        fetchBudgetData();
      } catch (error) {
        console.error('Failed to delete budget item:', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[70vh]">
        <div className="w-12 h-12 border-4 border-violet-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const categories = ['Venue', 'Catering', 'Decoration', 'Photography', 'Entertainment', 'Miscellaneous'];

  return (
    <div className="space-y-6">
      
      {/* Selector Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
        <div>
          <h1 className="text-xl font-black">Budget Management Dashboard</h1>
          <p className="text-xs text-slate-400 mt-1">Select an active event to log estimates and track spent amounts</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500">Event:</label>
          <select 
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="bg-slate-100 dark:bg-slate-700 text-xs font-bold px-3 py-2 rounded-xl border-none outline-none w-60 text-slate-800 dark:text-slate-200"
          >
            <option value="">Choose event...</option>
            {events.map(e => (
              <option key={e._id} value={e._id}>{e.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Stat Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Total Budget Limit</span>
            <h3 className="text-xl font-bold mt-2 text-slate-800 dark:text-slate-100">${summary.totalBudget?.toLocaleString()}</h3>
            <div className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1">
              <Info size={12} /> Set upon event registration
            </div>
          </div>
          
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Sum of Estimated Items</span>
            <h3 className="text-xl font-bold mt-2 text-violet-600 dark:text-violet-400">${summary.estimatedCost?.toLocaleString()}</h3>
            <div className="text-[10px] text-violet-400 mt-1.5 flex items-center gap-1">
              <PieChart size={12} /> Projected allocations
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Actual Cost Logged</span>
            <h3 className="text-xl font-bold mt-2 text-rose-500">${summary.actualCost?.toLocaleString()}</h3>
            <div className="text-[10px] text-rose-400 mt-1.5 flex items-center gap-1">
              <DollarSign size={12} /> Sum of spent expenses
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Remaining Budget</span>
            <h3 className={`text-xl font-bold mt-2 ${summary.remainingBudget >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
              ${summary.remainingBudget?.toLocaleString()}
            </h3>
            <div className={`text-[10px] mt-1.5 flex items-center gap-1 ${summary.remainingBudget >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              <Info size={12} /> {summary.remainingBudget >= 0 ? 'Within budget bounds' : 'Budget overrun detected'}
            </div>
          </div>
        </div>
      )}

      {/* Estimates list & Add button */}
      {selectedEventId && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
            <h3 className="font-bold text-sm">Estimated Budget Items</h3>
            <button 
              onClick={() => { reset(); setIsEditing(false); setShowAddModal(true); }}
              className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-xl text-xs font-semibold"
            >
              <Plus size={14} />
              Add Item
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-slate-400 text-[10px] font-bold uppercase border-b border-slate-100 dark:border-slate-700/80">
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3">Estimated Cost</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
                {budgetItems.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center py-8 text-slate-400">No budget estimates mapped yet for this event.</td>
                  </tr>
                ) : (
                  budgetItems.map(item => (
                    <tr key={item._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/10">
                      <td className="px-6 py-3">
                        <span className="bg-slate-100 dark:bg-slate-700 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-slate-500 dark:text-slate-400">{item.description}</td>
                      <td className="px-6 py-3 font-bold">${item.estimatedCost?.toLocaleString()}</td>
                      <td className="px-6 py-3 text-right flex justify-end gap-1.5">
                        <button onClick={() => handleEditClick(item)} className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20 rounded-lg">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDeleteClick(item._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD/EDIT ITEM MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50">
            <div className="h-14 border-b border-slate-100 dark:border-slate-700 px-6 flex justify-between items-center">
              <h3 className="font-bold text-sm">{isEditing ? 'Modify Estimate Item' : 'Add Estimate Item'}</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit(handleSaveItem)} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Category</label>
                <select {...register('category', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs">
                  <option value="">Choose category...</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Estimated Cost ($)</label>
                <input type="number" {...register('estimatedCost', { required: true, min: 0 })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Description</label>
                <textarea {...register('description', { required: true })} rows="3" className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs resize-none" placeholder="Details (e.g. Grand hall seating decoration package)"></textarea>
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 py-2 rounded-xl font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2 rounded-xl font-bold text-xs shadow-lg shadow-violet-500/20">
                  {isEditing ? 'Save Changes' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default BudgetManagement;
