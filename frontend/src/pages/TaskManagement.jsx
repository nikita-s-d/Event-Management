import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Plus, Edit2, Trash2, Calendar, User, Check, X, AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';

const TaskManagement = () => {
  const { api } = useAuth();
  const socket = useSocket();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTaskId, setEditTaskId] = useState(null);
  
  const { register, handleSubmit, reset, setValue } = useForm();

  const fetchInitialData = async () => {
    try {
      const [eventsRes, usersRes] = await Promise.all([
        api.get('/events'),
        api.get('/users')
      ]);
      setEvents(eventsRes.data);
      setUsers(usersRes.data);
      if (eventsRes.data.length > 0) {
        setSelectedEventId(eventsRes.data[0]._id);
      }
    } catch (error) {
      console.error('Failed to load events/users for tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async () => {
    if (!selectedEventId) return;
    try {
      const res = await api.get(`/tasks/event/${selectedEventId}`);
      setTasks(res.data);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [selectedEventId]);

  // Socket.io updates
  useEffect(() => {
    if (socket && selectedEventId) {
      const handleTaskUpdate = ({ eventId }) => {
        if (String(eventId) === String(selectedEventId)) {
          fetchTasks();
        }
      };

      socket.on('taskUpdate', handleTaskUpdate);
      return () => {
        socket.off('taskUpdate', handleTaskUpdate);
      };
    }
  }, [socket, selectedEventId]);

  const handleSaveTask = async (data) => {
    try {
      const payload = { ...data, event: selectedEventId };
      if (isEditing) {
        await api.put(`/tasks/${editTaskId}`, payload);
      } else {
        await api.post('/tasks', payload);
      }
      reset();
      setShowAddModal(false);
      setIsEditing(false);
      setEditTaskId(null);
      fetchTasks();
    } catch (error) {
      console.error('Failed to save task:', error);
    }
  };

  const handleEditClick = (task) => {
    setIsEditing(true);
    setEditTaskId(task._id);
    setValue('name', task.name);
    setValue('description', task.description);
    setValue('assignedTo', task.assignedTo?._id);
    setValue('priority', task.priority);
    // YYYY-MM-DD formatting
    const d = new Date(task.deadline);
    setValue('deadline', d.toISOString().split('T')[0]);
    setShowAddModal(true);
  };

  const handleDeleteClick = async (id) => {
    if (window.confirm('Delete this task?')) {
      try {
        await api.delete(`/tasks/${id}`);
        fetchTasks();
      } catch (error) {
        console.error('Failed to delete task:', error);
      }
    }
  };

  // Drag and Drop implementation
  const handleDragStart = (e, taskId) => {
    e.dataTransfer.setData('taskId', taskId);
  };

  const handleDrop = async (e, targetStatus) => {
    const taskId = e.dataTransfer.getData('taskId');
    if (taskId) {
      try {
        await api.patch(`/tasks/${taskId}/status`, { status: targetStatus });
        fetchTasks();
      } catch (error) {
        console.error('Failed to update task status:', error);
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

  // Filter tasks into Kanban columns
  const columns = {
    'Pending': tasks.filter(t => t.status === 'Pending'),
    'In Progress': tasks.filter(t => t.status === 'In Progress'),
    'Completed': tasks.filter(t => t.status === 'Completed'),
  };

  const getPriorityColor = (p) => {
    switch(p) {
      case 'High': return 'bg-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400';
      case 'Medium': return 'bg-amber-100 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Event Selector Card */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
        <div>
          <h1 className="text-xl font-black">Event Tasks Board</h1>
          <p className="text-xs text-slate-400 mt-1">Drag and drop cards across columns to coordinate workflows</p>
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

      {/* Kanban Board Grid */}
      {selectedEventId && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Object.keys(columns).map(colName => {
            const columnTasks = columns[colName];
            return (
              <div 
                key={colName}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, colName)}
                className="bg-slate-100/50 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-700/50 rounded-3xl p-5 flex flex-col min-h-[500px]"
              >
                
                {/* Column Title */}
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${colName === 'Completed' ? 'bg-emerald-500' : colName === 'In Progress' ? 'bg-amber-500' : 'bg-slate-400'}`} />
                    <h3 className="font-bold text-sm">{colName}</h3>
                  </div>
                  <span className="text-[10px] bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded-full font-bold">
                    {columnTasks.length}
                  </span>
                </div>

                {/* Task Cards list */}
                <div className="space-y-4 flex-1 overflow-y-auto">
                  {columnTasks.map(task => (
                    <div 
                      key={task._id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task._id)}
                      className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm cursor-grab hover:shadow transition-shadow space-y-3"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="font-bold text-xs line-clamp-1">{task.name}</h4>
                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                      </div>
                      
                      <p className="text-slate-400 text-[10px] line-clamp-2">{task.description}</p>
                      
                      <div className="flex justify-between items-center text-[10px] text-slate-400 pt-2 border-t border-slate-50 dark:border-slate-700/50">
                        <span className="flex items-center gap-1">
                          <Calendar size={12} /> {new Date(task.deadline).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1 font-bold">
                          <User size={12} /> {task.assignedTo?.name.split(' ')[0]}
                        </span>
                      </div>

                      <div className="flex justify-end gap-1 pt-1.5 border-t border-slate-50 dark:border-slate-700/50">
                        <button onClick={() => handleEditClick(task)} className="p-1 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/20 rounded-lg">
                          <Edit2 size={12} />
                        </button>
                        <button onClick={() => handleDeleteClick(task._id)} className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {columnTasks.length === 0 && (
                    <div className="text-center py-12 text-[10px] text-slate-400 flex flex-col items-center gap-1.5">
                      <AlertCircle size={24} className="text-slate-300" />
                      Drag cards here
                    </div>
                  )}
                </div>

                {/* Add task button inside column if Pending */}
                {colName === 'Pending' && (
                  <button 
                    onClick={() => { reset(); setIsEditing(false); setShowAddModal(true); }}
                    className="w-full mt-4 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 border border-slate-200/50 dark:border-slate-700/50 text-slate-500 py-2 rounded-xl text-xs font-semibold flex justify-center items-center gap-1.5 transition-colors"
                  >
                    <Plus size={14} /> Create Task
                  </button>
                )}

              </div>
            );
          })}
        </div>
      )}

      {/* CREATE/EDIT TASK MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50">
            <div className="h-14 border-b border-slate-100 dark:border-slate-700 px-6 flex justify-between items-center">
              <h3 className="font-bold text-sm">{isEditing ? 'Modify Task Details' : 'Create New Task'}</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit(handleSaveTask)} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Task Title</label>
                <input type="text" {...register('name', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. Sign catering contract" />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Assign To</label>
                <select {...register('assignedTo', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs">
                  <option value="">Select teammate...</option>
                  {users.map(u => (
                    <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Priority</label>
                  <select {...register('priority', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs">
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Deadline Date</label>
                  <input type="date" {...register('deadline', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Task Description</label>
                <textarea {...register('description')} rows="3" className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs resize-none" placeholder="Provide extra instructions..."></textarea>
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 py-2 rounded-xl font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2 rounded-xl font-bold text-xs shadow-lg shadow-violet-500/20">
                  {isEditing ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default TaskManagement;
