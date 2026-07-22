import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Plus, Check, Edit3, Trash, Send, AlertCircle, X, ChevronRight } from 'lucide-react';
import { useForm } from 'react-hook-form';

const EventPlanning = () => {
  const { user, api } = useAuth();
  const socket = useSocket();
  const [proposals, setProposals] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState(null);

  const { register, handleSubmit, reset, setValue } = useForm();
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);

  const fetchData = async () => {
    try {
      const propRes = await api.get('/proposals');
      setProposals(propRes.data);

      if (user.role === 'Admin' || user.role === 'Event Manager') {
        const eventRes = await api.get('/events');
        // Filter events that don't already have approved proposals
        setEvents(eventRes.data.filter(e => e.status !== 'Completed' && e.status !== 'Cancelled'));
      }
    } catch (error) {
      console.error('Failed to load proposal data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Socket.io updates
  useEffect(() => {
    if (socket) {
      const handlePropUpdate = (updatedProp) => {
        setProposals(prev => prev.map(p => p._id === updatedProp._id ? { ...p, ...updatedProp } : p));
        if (selectedProposal && selectedProposal._id === updatedProp._id) {
          setSelectedProposal(updatedProp);
        }
      };

      socket.on('proposalUpdate', handlePropUpdate);
      return () => {
        socket.off('proposalUpdate', handlePropUpdate);
      };
    }
  }, [socket, selectedProposal]);

  const handleSaveProposal = async (data) => {
    try {
      if (isEditing) {
        await api.put(`/proposals/${editId}`, data);
      } else {
        await api.post('/proposals', data);
      }
      reset();
      setShowCreateModal(false);
      setIsEditing(false);
      setEditId(null);
      fetchData();
    } catch (error) {
      console.error('Failed to save proposal:', error);
    }
  };

  const handleEditClick = (p) => {
    setIsEditing(true);
    setEditId(p._id);
    setValue('event', p.event._id);
    setValue('themeName', p.themeName);
    setValue('themeDescription', p.themeDescription);
    setValue('decorationPlan', p.decorationPlan);
    setValue('cateringPlan', p.cateringPlan);
    setValue('photographyPlan', p.photographyPlan);
    setValue('entertainmentPlan', p.entertainmentPlan);
    setShowCreateModal(true);
  };

  const handleSendToClient = async (id) => {
    try {
      await api.patch(`/proposals/${id}/send`);
      fetchData();
      alert('Proposal dispatched to Client successfully!');
    } catch (error) {
      console.error('Failed to send proposal:', error);
    }
  };

  const handleClientAction = async (id, action) => {
    try {
      const res = await api.patch(`/proposals/${id}/client-action`, { action });
      setSelectedProposal(res.data);
      fetchData();
    } catch (error) {
      console.error('Failed to complete action:', error);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this theme proposal?')) {
      try {
        await api.delete(`/proposals/${id}`);
        fetchData();
      } catch (error) {
        console.error('Failed to delete proposal:', error);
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
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Left 2 Columns: Proposals List */}
      <div className="lg:col-span-2 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black">Theme Proposals</h1>
            <p className="text-xs text-slate-500 mt-1">Design customized schedules, dining spreads, and theme packages</p>
          </div>
          {(user.role === 'Admin' || user.role === 'Event Manager') && (
            <button 
              onClick={() => { reset(); setIsEditing(false); setShowCreateModal(true); }}
              className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-lg shadow-violet-500/20"
            >
              <Plus size={16} />
              Create Proposal
            </button>
          )}
        </div>

        {/* Proposals List Card Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {proposals.length === 0 ? (
            <div className="col-span-2 bg-white dark:bg-slate-800 p-8 rounded-2xl border text-center text-slate-400 text-xs">
              No proposal drafts generated yet.
            </div>
          ) : (
            proposals.map((p) => (
              <div 
                key={p._id} 
                onClick={() => setSelectedProposal(p)}
                className={`bg-white dark:bg-slate-800 p-5 rounded-2xl border cursor-pointer hover:border-violet-500/40 hover:shadow-md transition-all flex flex-col justify-between ${
                  selectedProposal?._id === p._id ? 'border-violet-500 ring-2 ring-violet-500/10' : 'border-slate-100 dark:border-slate-700/50'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start">
                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                      p.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' :
                      p.status === 'Sent' ? 'bg-indigo-100 text-indigo-700' :
                      p.status === 'Revision Requested' ? 'bg-amber-100 text-amber-700' :
                      p.status === 'Rejected' ? 'bg-red-100 text-red-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {p.status}
                    </span>
                    <span className="text-[10px] text-slate-400">{new Date(p.createdAt).toLocaleDateString()}</span>
                  </div>
                  <h3 className="font-bold text-sm mt-3">{p.themeName}</h3>
                  <p className="text-slate-400 text-[11px] truncate mt-1">{p.event?.name}</p>
                </div>

                <div className="flex justify-between items-center mt-5 pt-3 border-t border-slate-50 dark:border-slate-700/50">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    Click to review <ChevronRight size={12} />
                  </span>
                  {(user.role === 'Admin' || user.role === 'Event Manager') && (
                    <div className="flex gap-2">
                      {p.status === 'Draft' && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleSendToClient(p._id); }}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 rounded-lg"
                          title="Send to Client"
                        >
                          <Send size={14} />
                        </button>
                      )}
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleEditClick(p); }}
                        className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20 rounded-lg"
                        title="Edit"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDelete(p._id); }}
                        className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg"
                        title="Delete"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  )}
                </div>

              </div>
            ))
          )}
        </div>
      </div>

      {/* Right 1 Column: Preview & Review Actions */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50 p-6 flex flex-col justify-between shadow-sm min-h-[500px]">
        {selectedProposal ? (
          <div className="flex-1 flex flex-col justify-between h-full">
            <div className="space-y-4">
              <div>
                <span className="text-[9px] bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-400 px-2 py-0.5 rounded-full font-semibold">
                  Proposal: {selectedProposal.status}
                </span>
                <h2 className="text-base font-bold mt-2">{selectedProposal.themeName}</h2>
                <p className="text-xs text-slate-500 mt-1">{selectedProposal.themeDescription || 'No description provided.'}</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-700 text-xs">
                <div>
                  <h4 className="font-bold text-[10px] text-slate-400 uppercase tracking-wider">Decoration Plan</h4>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{selectedProposal.decorationPlan || 'None specified'}</p>
                </div>
                <div>
                  <h4 className="font-bold text-[10px] text-slate-400 uppercase tracking-wider">Catering & Dining Menu</h4>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{selectedProposal.cateringPlan || 'None specified'}</p>
                </div>
                <div>
                  <h4 className="font-bold text-[10px] text-slate-400 uppercase tracking-wider">Photography & Cinematography</h4>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{selectedProposal.photographyPlan || 'None specified'}</p>
                </div>
                <div>
                  <h4 className="font-bold text-[10px] text-slate-400 uppercase tracking-wider">Entertainment & Lights</h4>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{selectedProposal.entertainmentPlan || 'None specified'}</p>
                </div>
              </div>
            </div>

            {/* Client approval panel */}
            {user.role === 'Client' && selectedProposal.status === 'Sent' ? (
              <div className="pt-6 border-t border-slate-100 dark:border-slate-700 space-y-2">
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleClientAction(selectedProposal._id, 'Request Changes')}
                    className="flex-1 bg-amber-500 hover:bg-amber-600 text-white py-2 rounded-xl text-xs font-bold"
                  >
                    Request Changes
                  </button>
                  <button 
                    onClick={() => handleClientAction(selectedProposal._id, 'Reject')}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-xl text-xs font-bold"
                  >
                    Reject
                  </button>
                </div>
                <button 
                  onClick={() => handleClientAction(selectedProposal._id, 'Approve')}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl text-xs font-bold flex justify-center items-center gap-1.5 shadow-lg shadow-emerald-500/20"
                >
                  <Check size={16} />
                  Approve Theme Proposal
                </button>
              </div>
            ) : (
              <div className="pt-6 border-t border-slate-100 dark:border-slate-700 text-center text-xs text-slate-400 flex items-center justify-center gap-1">
                <AlertCircle size={14} />
                {selectedProposal.status === 'Draft' ? 'Draft must be sent to client' : `Proposal is currently: ${selectedProposal.status}`}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-center text-xs p-6">
            <AlertCircle size={36} className="text-slate-300 mb-3" />
            Select a proposal to view decoration plans, catering schemes, and client action cards.
          </div>
        )}
      </div>

      {/* CREATE PROPOSAL MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50">
            <div className="h-14 border-b border-slate-100 dark:border-slate-700 px-6 flex justify-between items-center">
              <h3 className="font-bold text-sm">{isEditing ? 'Modify Event Proposal' : 'Draft Theme Proposal'}</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit(handleSaveProposal)} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Target Event</label>
                <select {...register('event', { required: true })} disabled={isEditing} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs">
                  <option value="">Select Event...</option>
                  {events.map(e => (
                    <option key={e._id} value={e._id}>{e.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Theme Name</label>
                  <input type="text" {...register('themeName', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. Royal Gold Classic" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Catering Plan</label>
                  <input type="text" {...register('cateringPlan')} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. 5-course Italian buffet" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Theme Description</label>
                <textarea {...register('themeDescription')} rows="2" className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs resize-none" placeholder="Provide background concept..."></textarea>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Decoration Details</label>
                  <input type="text" {...register('decorationPlan')} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="Flowers, arches, etc." />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Photography Details</label>
                  <input type="text" {...register('photographyPlan')} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="Drone, video, booths" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Entertainment Plan</label>
                <input type="text" {...register('entertainmentPlan')} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="DJ, Sound System, lighting fixtures" />
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowCreateModal(false)} className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 py-2.5 rounded-xl font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2.5 rounded-xl font-bold text-xs shadow-lg shadow-violet-500/20">
                  {isEditing ? 'Save Changes' : 'Save Proposal Draft'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default EventPlanning;
