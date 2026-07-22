import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Plus, Eye, Edit2, Trash2, X, Calendar as CalendarIcon, DollarSign, MapPin, Users } from 'lucide-react';
import { useForm } from 'react-hook-form';

const EventManagement = () => {
  const { user, api } = useAuth();
  const socket = useSocket();
  const [events, setEvents] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm();
  const [isEditing, setIsEditing] = useState(false);
  const [editEventId, setEditEventId] = useState(null);

  const fetchEvents = async () => {
    try {
      const response = await api.get('/events');
      setEvents(response.data);
    } catch (error) {
      console.error('Failed to load events:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchClients = async () => {
    if (user.role === 'Admin' || user.role === 'Event Manager') {
      try {
        const response = await api.get('/users/role/Client');
        setClients(response.data);
      } catch (error) {
        console.error('Failed to load clients:', error);
      }
    }
  };

  useEffect(() => {
    fetchEvents();
    fetchClients();
  }, []);

  // Socket.io Real-time listeners
  useEffect(() => {
    if (socket) {
      socket.on('eventStatusChanged', ({ eventId, status }) => {
        setEvents(prev => prev.map(e => e._id === eventId ? { ...e, status } : e));
      });
      return () => {
        socket.off('eventStatusChanged');
      };
    }
  }, [socket]);

  const handleCreateSubmit = async (data, status) => {
    try {
      const payload = { ...data, status };
      if (isEditing) {
        await api.put(`/events/${editEventId}`, payload);
      } else {
        await api.post('/events', payload);
      }
      reset();
      setShowCreateModal(false);
      setIsEditing(false);
      setEditEventId(null);
      fetchEvents();
    } catch (error) {
      console.error('Failed to save event:', error);
    }
  };

  const handleEditClick = (event) => {
    setIsEditing(true);
    setEditEventId(event._id);
    setValue('name', event.name);
    setValue('type', event.type);
    // Format date string for HTML input (YYYY-MM-DD)
    const d = new Date(event.date);
    const dateFormatted = d.toISOString().split('T')[0];
    setValue('date', dateFormatted);
    setValue('time', event.time);
    setValue('venue', event.venue);
    setValue('city', event.city);
    setValue('expectedGuests', event.expectedGuests);
    setValue('budget', event.budget);
    setValue('description', event.description);
    if (event.client) {
      setValue('client', event.client._id);
    }
    setShowCreateModal(true);
  };

  const handleDeleteClick = async (id) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      try {
        await api.delete(`/events/${id}`);
        fetchEvents();
      } catch (error) {
        console.error('Failed to delete event:', error);
      }
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.patch(`/events/${id}/status`, { status: newStatus });
      fetchEvents();
    } catch (error) {
      console.error('Failed to change status:', error);
    }
  };

  const openViewModal = (event) => {
    setSelectedEvent(event);
    setShowViewModal(true);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[70vh]">
        <div className="w-12 h-12 border-4 border-violet-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const allowedStatuses = ['Draft', 'Submitted', 'Approved', 'Planning', 'Ongoing', 'Completed', 'Cancelled'];

  const eventTypes = [
    'Weddings', 'Birthday Parties', 'Corporate Events', 'College Functions',
    'Cultural Programs', 'Product Launches', 'Conferences', 'Engagement Functions',
    'Anniversary Celebrations', 'Private Parties'
  ];

  return (
    <div className="space-y-6">
      
      {/* Header Row */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black">Event Management</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Submit, organize, and monitor all celebrations</p>
        </div>
        
        {/* Create Button (Clients can submit, Manager/Admin can create) */}
        <button 
          onClick={() => { reset(); setIsEditing(false); setShowCreateModal(true); }}
          className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-violet-500/20 transition-all"
        >
          <Plus size={18} />
          {user.role === 'Client' ? 'Submit Event Request' : 'Create Event'}
        </button>
      </div>

      {/* Events List Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/50 text-slate-400 text-[10px] font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-700">
                <th className="px-6 py-4">Event Name</th>
                <th className="px-6 py-4">Client</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Budget</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
              {events.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-10 text-slate-400">No events found. Start by submitting a request.</td>
                </tr>
              ) : (
                events.map((event) => (
                  <tr key={event._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-800 dark:text-slate-100">{event.name}</td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{event.client?.name || 'Self'}</td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{new Date(event.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 font-semibold">${event.budget?.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      {user.role === 'Admin' || user.role === 'Event Manager' ? (
                        <select 
                          value={event.status} 
                          onChange={(e) => handleStatusChange(event._id, e.target.value)}
                          className="bg-slate-100 dark:bg-slate-700 text-xs font-semibold px-2 py-1 rounded-lg border-none outline-none text-slate-700 dark:text-slate-300"
                        >
                          {allowedStatuses.map(st => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      ) : (
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          event.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' :
                          event.status === 'Planning' ? 'bg-amber-100 text-amber-700' :
                          event.status === 'Draft' ? 'bg-slate-100 text-slate-600' :
                          'bg-indigo-100 text-indigo-700'
                        }`}>
                          {event.status}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right flex justify-end gap-2">
                      <button onClick={() => openViewModal(event)} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-lg" title="View Details">
                        <Eye size={16} />
                      </button>
                      {(user.role === 'Admin' || user.role === 'Event Manager') && (
                        <>
                          <button onClick={() => handleEditClick(event)} className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20 rounded-lg" title="Edit">
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => handleDeleteClick(event._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg" title="Delete">
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE/EDIT EVENT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50">
            <div className="h-14 border-b border-slate-100 dark:border-slate-700 px-6 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
              <h3 className="font-bold text-sm">{isEditing ? 'Edit Event Details' : 'Create Event Draft / Submit'}</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit((data) => handleCreateSubmit(data, isEditing ? undefined : 'Draft'))} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Event Name</label>
                  <input type="text" {...register('name', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. Anniversary Gala Dinner" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Event Type</label>
                  <select {...register('type', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs">
                    {eventTypes.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Event Date</label>
                  <input type="date" {...register('date', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Time</label>
                  <input type="text" {...register('time', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. 06:00 PM" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Expected Guests</label>
                  <input type="number" {...register('expectedGuests', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Venue</label>
                  <input type="text" {...register('venue', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. Oakwood Ballroom" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">City</label>
                  <input type="text" {...register('city', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. Metropolis" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Estimated Budget Limit ($)</label>
                  <input type="number" {...register('budget', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
                </div>
                {(user.role === 'Admin' || user.role === 'Event Manager') && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Client Assignee</label>
                    <select {...register('client')} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs">
                      <option value="">Select client...</option>
                      {clients.map(c => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Event Description</label>
                <textarea {...register('description')} rows="3" className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs resize-none" placeholder="Provide extra requirements or details..."></textarea>
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowCreateModal(false)} className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 py-2.5 rounded-xl font-bold text-xs">
                  Cancel
                </button>
                
                {/* Dual actions: Save draft or Submit request */}
                {!isEditing ? (
                  <>
                    <button type="submit" className="flex-1 bg-slate-700 text-slate-200 py-2.5 rounded-xl font-bold text-xs hover:bg-slate-600">
                      Save Draft
                    </button>
                    <button type="button" onClick={handleSubmit((d) => handleCreateSubmit(d, 'Submitted'))} className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2.5 rounded-xl font-bold text-xs shadow-lg shadow-violet-500/20">
                      Submit Event
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={handleSubmit((d) => handleCreateSubmit(d, undefined))} className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2.5 rounded-xl font-bold text-xs shadow-lg shadow-violet-500/20">
                    Save Changes
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW EVENT DETAILS MODAL */}
      {showViewModal && selectedEvent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50">
            <div className="h-14 border-b border-slate-100 dark:border-slate-700 px-6 flex justify-between items-center">
              <h3 className="font-bold text-sm">Event Comprehensive Details</h3>
              <button onClick={() => setShowViewModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 space-y-5">
              <div>
                <span className="text-[10px] bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-400 px-2.5 py-0.5 rounded-full font-bold">
                  {selectedEvent.type}
                </span>
                <h2 className="text-lg font-black mt-2">{selectedEvent.name}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{selectedEvent.description || 'No description provided.'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-b border-slate-100 dark:border-slate-700 py-4 text-xs">
                <div className="flex items-center gap-2">
                  <CalendarIcon size={16} className="text-slate-400" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Date & Time</span>
                    <span className="font-bold">{new Date(selectedEvent.date).toLocaleDateString()} at {selectedEvent.time}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <MapPin size={16} className="text-slate-400" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Venue & Location</span>
                    <span className="font-bold">{selectedEvent.venue}, {selectedEvent.city}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <DollarSign size={16} className="text-slate-400" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Allocated Budget Limit</span>
                    <span className="font-bold">${selectedEvent.budget?.toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Users size={16} className="text-slate-400" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Expected Guests</span>
                    <span className="font-bold">{selectedEvent.expectedGuests} Guests</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block">Client Partner</span>
                  <span className="font-bold">{selectedEvent.client?.name || 'Self'}</span>
                  <span className="text-slate-400 block mt-0.5">{selectedEvent.client?.email}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Assigned Event Manager</span>
                  <span className="font-bold">{selectedEvent.manager?.name || 'Unassigned'}</span>
                  <span className="text-slate-400 block mt-0.5">{selectedEvent.manager?.email || 'Assign a manager to start planning'}</span>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-700">
                <button onClick={() => setShowViewModal(false)} className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-6 py-2 rounded-xl font-bold text-xs">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default EventManagement;
