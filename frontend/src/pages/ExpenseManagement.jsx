import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Plus, Edit2, Trash2, Wallet, DollarSign, Info, X } from 'lucide-react';
import { useForm } from 'react-hook-form';

const ExpenseManagement = () => {
  const { api } = useAuth();
  const socket = useSocket();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editExpenseId, setEditExpenseId] = useState(null);
  const { register, handleSubmit, reset, setValue } = useForm();

  const fetchEvents = async () => {
    try {
      const res = await api.get('/events');
      setEvents(res.data);
      if (res.data.length > 0) {
        setSelectedEventId(res.data[0]._id);
      }
    } catch (error) {
      console.error('Failed to load events for expenses:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchExpenseData = async () => {
    if (!selectedEventId) return;
    try {
      const [expRes, summaryRes] = await Promise.all([
        api.get(`/expenses/event/${selectedEventId}`),
        api.get(`/budgets/summary/${selectedEventId}`)
      ]);
      setExpenses(expRes.data);
      setSummary(summaryRes.data);
    } catch (error) {
      console.error('Failed to fetch expense details:', error);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    fetchExpenseData();
  }, [selectedEventId]);

  // Socket.io updates
  useEffect(() => {
    if (socket && selectedEventId) {
      const handleUpdate = ({ eventId }) => {
        if (String(eventId) === String(selectedEventId)) {
          fetchExpenseData();
        }
      };

      socket.on('budgetUpdate', handleUpdate);
      return () => {
        socket.off('budgetUpdate', handleUpdate);
      };
    }
  }, [socket, selectedEventId]);

  const handleSaveExpense = async (data) => {
    try {
      const payload = { ...data, event: selectedEventId };
      if (isEditing) {
        await api.put(`/expenses/${editExpenseId}`, payload);
      } else {
        await api.post('/expenses', payload);
      }
      reset();
      setShowAddModal(false);
      setIsEditing(false);
      setEditExpenseId(null);
      fetchExpenseData();
    } catch (error) {
      console.error('Failed to save expense:', error);
    }
  };

  const handleEditClick = (exp) => {
    setIsEditing(true);
    setEditExpenseId(exp._id);
    setValue('name', exp.name);
    setValue('category', exp.category);
    setValue('amount', exp.amount);
    setValue('notes', exp.notes);
    setShowAddModal(true);
  };

  const handleDeleteClick = async (id) => {
    if (window.confirm('Delete this actual expense item?')) {
      try {
        await api.delete(`/expenses/${id}`);
        fetchExpenseData();
      } catch (error) {
        console.error('Failed to delete expense:', error);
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
      
      {/* Event selection card */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
        <div>
          <h1 className="text-xl font-black">Expense Management</h1>
          <p className="text-xs text-slate-400 mt-1">Select an active event to log actual vendor payouts and expenses</p>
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

      {/* Expense summary cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Total Budget Cap</span>
            <h3 className="text-xl font-bold mt-2">${summary.totalBudget?.toLocaleString()}</h3>
            <span className="text-[9px] text-slate-400 block mt-1.5 flex items-center gap-1">
              <Info size={12} /> Limit set by client
            </span>
          </div>

          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Total Expenses Spent</span>
            <h3 className="text-xl font-bold mt-2 text-rose-500">${summary.actualCost?.toLocaleString()}</h3>
            <span className="text-[9px] text-rose-400 block mt-1.5 flex items-center gap-1">
              <Wallet size={12} /> Actual money paid out
            </span>
          </div>

          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Remaining Balance</span>
            <h3 className={`text-xl font-bold mt-2 ${summary.remainingBudget >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
              ${summary.remainingBudget?.toLocaleString()}
            </h3>
            <span className={`text-[9px] block mt-1.5 flex items-center gap-1 ${summary.remainingBudget >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              <DollarSign size={12} /> {summary.remainingBudget >= 0 ? 'Within budget bounds' : 'Budget limit exceeded'}
            </span>
          </div>
        </div>
      )}

      {/* Expenses Table list */}
      {selectedEventId && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
            <h3 className="font-bold text-sm">Actual Logged Expenses</h3>
            <button 
              onClick={() => { reset(); setIsEditing(false); setShowAddModal(true); }}
              className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-xl text-xs font-semibold shadow-sm"
            >
              <Plus size={14} />
              Add Expense
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-slate-400 text-[10px] font-bold uppercase border-b border-slate-100 dark:border-slate-700">
                  <th className="px-6 py-3">Expense Name</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Notes</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-8 text-slate-400">No actual expenses logged yet for this event.</td>
                  </tr>
                ) : (
                  expenses.map(exp => (
                    <tr key={exp._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/10">
                      <td className="px-6 py-3 font-semibold">{exp.name}</td>
                      <td className="px-6 py-3">
                        <span className="bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          {exp.category}
                        </span>
                      </td>
                      <td className="px-6 py-3 font-bold text-rose-500">${exp.amount?.toLocaleString()}</td>
                      <td className="px-6 py-3 text-slate-400 max-w-[200px] truncate">{exp.notes || '-'}</td>
                      <td className="px-6 py-3 text-right flex justify-end gap-1.5">
                        <button onClick={() => handleEditClick(exp)} className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20 rounded-lg">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDeleteClick(exp._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg">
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

      {/* ADD/EDIT EXPENSE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50">
            <div className="h-14 border-b border-slate-100 dark:border-slate-700 px-6 flex justify-between items-center">
              <h3 className="font-bold text-sm">{isEditing ? 'Modify Expense details' : 'Log Actual Expense'}</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit(handleSaveExpense)} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Expense Name / Title</label>
                <input type="text" {...register('name', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. Wedding flower centerpiece deposit" />
              </div>

              <div className="grid grid-cols-2 gap-4">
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
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Amount Spent ($)</label>
                  <input type="number" {...register('amount', { required: true, min: 0 })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Notes / Description</label>
                <textarea {...register('notes')} rows="3" className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs resize-none" placeholder="Provide receipt references or comments..."></textarea>
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 py-2 rounded-xl font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2 rounded-xl font-bold text-xs shadow-lg shadow-violet-500/20">
                  {isEditing ? 'Save Changes' : 'Log Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default ExpenseManagement;
