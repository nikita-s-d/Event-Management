import React, { useEffect, useState } from 'react';
import { useAuth, API_BASE_URL } from '../context/AuthContext';
import { Plus, Download, Eye, Trash2, FileText, Check, DollarSign, X } from 'lucide-react';
import { useForm } from 'react-hook-form';

const InvoiceManagement = () => {
  const { user, api } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [events, setEvents] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showModal, setShowModal] = useState(false);
  const { register, handleSubmit, reset, setValue } = useForm();

  const fetchData = async () => {
    try {
      const invRes = await api.get('/invoices');
      setInvoices(invRes.data);

      if (user.role === 'Admin' || user.role === 'Event Manager') {
        const [evtRes, cltRes] = await Promise.all([
          api.get('/events'),
          api.get('/users/role/Client')
        ]);
        setEvents(evtRes.data);
        setClients(cltRes.data);
      }
    } catch (error) {
      console.error('Failed to load invoice modules data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleGenerateInvoice = async (data) => {
    try {
      await api.post('/invoices', data);
      reset();
      setShowModal(false);
      fetchData();
    } catch (error) {
      console.error('Failed to generate invoice:', error);
    }
  };

  const handleDownload = (filePath) => {
    window.open(`${API_BASE_URL}${filePath}`, '_blank');
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this invoice permanent?')) {
      try {
        await api.delete(`/invoices/${id}`);
        fetchData();
      } catch (error) {
        console.error('Failed to delete invoice:', error);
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

  return (
    <div className="space-y-6">
      
      {/* Header card */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black">Invoice Management</h1>
          <p className="text-xs text-slate-500 mt-1">Review event payouts, tax calculations, and print client invoices</p>
        </div>
        
        {(user.role === 'Admin' || user.role === 'Event Manager') && (
          <button 
            onClick={() => { reset(); setShowModal(true); }}
            className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-lg shadow-violet-500/20"
          >
            <Plus size={16} />
            Generate Invoice
          </button>
        )}
      </div>

      {/* Invoice list table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/50 text-slate-400 text-[10px] font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-700">
                <th className="px-6 py-4">Client Name</th>
                <th className="px-6 py-4">Event</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Tax (GST)</th>
                <th className="px-6 py-4">Total Amount</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-slate-400">No invoices generated yet.</td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors">
                    <td className="px-6 py-4 font-bold">{inv.client?.name || 'Self'}</td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{inv.event?.name}</td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">${inv.amount?.toLocaleString()}</td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">${inv.tax?.toLocaleString()}</td>
                    <td className="px-6 py-4 font-bold text-violet-600 dark:text-violet-400">${inv.total?.toLocaleString()}</td>
                    <td className="px-6 py-4 text-slate-400">{new Date(inv.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-right flex justify-end gap-2">
                      <button onClick={() => handleDownload(inv.filePath)} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-lg" title="Open PDF">
                        <Eye size={16} />
                      </button>
                      <button onClick={() => handleDownload(inv.filePath)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 rounded-lg" title="Download">
                        <Download size={16} />
                      </button>
                      {(user.role === 'Admin' || user.role === 'Event Manager') && (
                        <button onClick={() => handleDelete(inv._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* GENERATE INVOICE MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50">
            <div className="h-14 border-b border-slate-100 dark:border-slate-700 px-6 flex justify-between items-center">
              <h3 className="font-bold text-sm">Generate Invoice PDF</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit(handleGenerateInvoice)} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Target Client Partner</label>
                <select {...register('client', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs">
                  <option value="">Select client...</option>
                  {clients.map(c => (
                    <option key={c._id} value={c._id}>{c.name} ({c.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Target Event</label>
                <select {...register('event', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs">
                  <option value="">Select event...</option>
                  {events.map(e => (
                    <option key={e._id} value={e._id}>{e.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Base Amount ($)</label>
                  <input type="number" {...register('amount', { required: true, min: 0 })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 font-sans">Tax / GST ($)</label>
                  <input type="number" {...register('tax', { required: true, min: 0 })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Service & Charges Details</label>
                <textarea {...register('serviceDetails', { required: true })} rows="3" className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs resize-none" placeholder="Provide billing breakdown..."></textarea>
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 py-2.5 rounded-xl font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2.5 rounded-xl font-bold text-xs shadow-lg shadow-violet-500/20">
                  Generate PDF
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default InvoiceManagement;
