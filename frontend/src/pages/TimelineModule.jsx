import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, Edit2, Trash2, Clock, Calendar, User, ToggleLeft, ToggleRight, X } from 'lucide-react';
import { useForm } from 'react-hook-form';

const TimelineModule = () => {
  const { api } = useAuth();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [activities, setActivities] = useState([]);
  const [viewMode, setViewMode] = useState('list'); // 'list' (Timeline) or 'calendar'
  const [loading, setLoading] = useState(true);

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  const { register, handleSubmit, reset, setValue } = useForm();

  const fetchEvents = async () => {
    try {
      const res = await api.get('/events');
      setEvents(res.data);
      if (res.data.length > 0) {
        setSelectedEventId(res.data[0]._id);
      }
    } catch (error) {
      console.error('Failed to load events for timeline:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchActivities = async () => {
    if (!selectedEventId) return;
    try {
      const res = await api.get(`/timelines/event/${selectedEventId}`);
      setActivities(res.data);
    } catch (error) {
      console.error('Failed to load timeline activities:', error);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    fetchActivities();
  }, [selectedEventId]);

  const handleSaveActivity = async (data) => {
    try {
      const payload = { ...data, event: selectedEventId };
      if (isEditing) {
        await api.put(`/timelines/${editId}`, payload);
      } else {
        await api.post('/timelines', payload);
      }
      reset();
      setShowModal(false);
      setIsEditing(false);
      setEditId(null);
      fetchActivities();
    } catch (error) {
      console.error('Failed to save activity:', error);
    }
  };

  const handleEditClick = (act) => {
    setIsEditing(true);
    setEditId(act._id);
    setValue('name', act.name);
    setValue('startTime', act.startTime);
    setValue('endTime', act.endTime);
    setValue('responsiblePerson', act.responsiblePerson);
    setShowModal(true);
  };

  const handleDeleteClick = async (id) => {
    if (window.confirm('Delete this timeline activity?')) {
      try {
        await api.delete(`/timelines/${id}`);
        fetchActivities();
      } catch (error) {
        console.error('Failed to delete activity:', error);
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
      
      {/* Event Selection and view toggles */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
        <div className="flex items-center gap-3">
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

        <div className="flex items-center gap-4 text-xs font-semibold">
          <button 
            onClick={() => setViewMode(viewMode === 'list' ? 'calendar' : 'list')}
            className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700"
          >
            {viewMode === 'list' ? (
              <>
                <ToggleLeft size={24} className="text-violet-600" />
                <span>Switch to Calendar Grid</span>
              </>
            ) : (
              <>
                <ToggleRight size={24} className="text-violet-600" />
                <span>Switch to Timeline List</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Activities Content View */}
      {selectedEventId && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Mapped view (Timeline / Calendar) */}
          <div className="lg:col-span-2 space-y-4">
            
            <div className="flex justify-between items-center bg-white dark:bg-slate-800 px-6 py-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
              <h3 className="font-bold text-sm">Event Schedule</h3>
              <button 
                onClick={() => { reset(); setIsEditing(false); setShowModal(true); }}
                className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-xl text-xs font-semibold"
              >
                <Plus size={14} /> Add Activity
              </button>
            </div>

            {viewMode === 'list' ? (
              /* Chronological list view */
              <div className="relative pl-6 border-l border-violet-500/20 space-y-6 ml-3 py-4">
                {activities.length === 0 ? (
                  <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl border text-center text-slate-400 text-xs pl-0 ml-[-25px]">
                    No schedule activities mapped.
                  </div>
                ) : (
                  activities.map((act) => (
                    <div key={act._id} className="relative bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex justify-between items-start">
                      
                      {/* Timeline dot */}
                      <span className="absolute left-[-29px] top-7 w-3 h-3 rounded-full bg-violet-600 border-4 border-slate-50 dark:border-slate-900" />
                      
                      <div className="space-y-1.5">
                        <h4 className="font-bold text-xs">{act.name}</h4>
                        <div className="flex flex-wrap gap-3 text-[10px] text-slate-400">
                          <span className="flex items-center gap-1 font-bold">
                            <Clock size={12} /> {act.startTime} - {act.endTime}
                          </span>
                          <span className="flex items-center gap-1">
                            <User size={12} /> Coord: {act.responsiblePerson}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-1.5">
                        <button onClick={() => handleEditClick(act)} className="p-1 text-amber-500 hover:bg-amber-50 rounded-lg">
                          <Edit2 size={12} />
                        </button>
                        <button onClick={() => handleDeleteClick(act._id)} className="p-1 text-red-500 hover:bg-red-50 rounded-lg">
                          <Trash2 size={12} />
                        </button>
                      </div>

                    </div>
                  ))
                )}
              </div>
            ) : (
              /* Calendar grid view */
              <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm grid grid-cols-1 divide-y divide-slate-100 dark:divide-slate-700">
                {activities.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-xs">No calendar slots mapped.</div>
                ) : (
                  activities.map((act) => (
                    <div key={act._id} className="py-3 flex items-center justify-between text-xs">
                      <span className="w-24 font-bold text-violet-600 dark:text-violet-400">{act.startTime}</span>
                      <div className="flex-1 px-4">
                        <h5 className="font-bold text-slate-800 dark:text-slate-100">{act.name}</h5>
                        <p className="text-[10px] text-slate-400">Responsible: {act.responsiblePerson}</p>
                      </div>
                      <span className="text-slate-400 font-semibold">{act.endTime}</span>
                    </div>
                  ))
                )}
              </div>
            )}

          </div>

          {/* Simple Info Guide Card */}
          <div className="bg-gradient-to-br from-violet-600 to-indigo-600 text-white rounded-3xl p-6 shadow-xl shadow-indigo-500/10 flex flex-col justify-between h-fit">
            <div>
              <Calendar size={32} className="text-violet-200" />
              <h3 className="font-black text-sm mt-4">Hourly Schedule Manager</h3>
              <p className="text-violet-100 text-[11px] mt-2 leading-relaxed">
                Log the step-by-step breakdown of your event day. Ensure vendor setups, welcome dinners, ceremonies, and speeches start and finish on schedule.
              </p>
            </div>
            <div className="mt-8 text-[10px] text-violet-200 border-t border-violet-500/30 pt-4">
              Tip: Assign coordinates to each timeline entry.
            </div>
          </div>

        </div>
      )}

      {/* CREATE/EDIT ACTIVITY DIALOG */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50">
            <div className="h-14 border-b border-slate-100 dark:border-slate-700 px-6 flex justify-between items-center">
              <h3 className="font-bold text-sm">{isEditing ? 'Modify Timeline Activity' : 'Add Activity entry'}</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit(handleSaveActivity)} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Activity Name</label>
                <input type="text" {...register('name', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. Guest welcoming & registrations" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Start Time</label>
                  <input type="text" {...register('startTime', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. 09:00 AM" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">End Time</label>
                  <input type="text" {...register('endTime', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. 11:30 AM" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Responsible Person / Coordinate</label>
                <input type="text" {...register('responsiblePerson', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. Emma Manager" />
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 py-2 rounded-xl font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2 rounded-xl font-bold text-xs shadow-lg shadow-violet-500/20">
                  {isEditing ? 'Save Changes' : 'Add Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default TimelineModule;
