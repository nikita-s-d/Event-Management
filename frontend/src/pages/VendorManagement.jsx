import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, Edit2, Trash2, BookOpen, Link, UserCheck, X } from 'lucide-react';
import { useForm } from 'react-hook-form';

const VendorManagement = () => {
  const { user, api } = useAuth();
  const [activeTab, setActiveTab] = useState('directory'); // 'directory' or 'assignments'
  const [vendors, setVendors] = useState([]);
  const [events, setEvents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals & Forms
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);

  const { register: regVendor, handleSubmit: handleVendorSubmit, reset: resetVendor, setValue: setVendorVal } = useForm();
  const { register: regAssign, handleSubmit: handleAssignSubmit, reset: resetAssign } = useForm();

  const fetchVendorData = async () => {
    try {
      const vRes = await api.get('/vendors');
      setVendors(vRes.data);

      if (user.role === 'Admin' || user.role === 'Event Manager') {
        const eRes = await api.get('/events');
        setEvents(eRes.data);
        if (eRes.data.length > 0) {
          setSelectedEventId(eRes.data[0]._id);
        }
      }
    } catch (error) {
      console.error('Failed to load vendors:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAssignments = async () => {
    if (!selectedEventId) return;
    try {
      const aRes = await api.get(`/vendors/assign/event/${selectedEventId}`);
      setAssignments(aRes.data);
    } catch (error) {
      console.error('Failed to load vendor bookings:', error);
    }
  };

  useEffect(() => {
    fetchVendorData();
  }, []);

  useEffect(() => {
    fetchAssignments();
  }, [selectedEventId]);

  const onSaveVendor = async (data) => {
    try {
      if (isEditing) {
        await api.put(`/vendors/${editId}`, data);
      } else {
        await api.post('/vendors', data);
      }
      resetVendor();
      setShowVendorModal(false);
      setIsEditing(false);
      setEditId(null);
      fetchVendorData();
    } catch (error) {
      console.error('Failed to save vendor profile:', error);
    }
  };

  const onEditVendor = (v) => {
    setIsEditing(true);
    setEditId(v._id);
    setVendorVal('name', v.name);
    setVendorVal('companyName', v.companyName);
    setVendorVal('category', v.category);
    setVendorVal('email', v.email);
    setVendorVal('phone', v.phone);
    setVendorVal('address', v.address);
    setVendorVal('serviceDescription', v.serviceDescription);
    setShowVendorModal(true);
  };

  const onDeleteVendor = async (id) => {
    if (window.confirm('Delete this vendor profile?')) {
      try {
        await api.delete(`/vendors/${id}`);
        fetchVendorData();
      } catch (error) {
        console.error('Failed to remove vendor:', error);
      }
    }
  };

  const onAssignVendor = async (data) => {
    try {
      const payload = { ...data, event: selectedEventId };
      await api.post('/vendors/assign', payload);
      resetAssign();
      setShowAssignModal(false);
      fetchAssignments();
    } catch (error) {
      console.error('Failed to assign vendor:', error);
    }
  };

  const onRemoveAssignment = async (assignId) => {
    if (window.confirm('Remove this vendor assignment?')) {
      try {
        await api.delete(`/vendors/assign/${assignId}`);
        fetchAssignments();
      } catch (error) {
        console.error('Failed to remove assignment:', error);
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

  const vendorCategories = ['Catering', 'Decoration', 'Photography', 'DJ', 'Sound', 'Lighting'];

  return (
    <div className="space-y-6">
      
      {/* Header and navigation tabs */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black">Vendor & Operations</h1>
          <p className="text-xs text-slate-500 mt-1">Book caterers, photostudios, sound engineers, and decoration suppliers</p>
        </div>

        {/* Tab switchers */}
        <div className="flex bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-100 dark:border-slate-700/50 text-xs">
          <button 
            onClick={() => setActiveTab('directory')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold transition-all ${activeTab === 'directory' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <BookOpen size={14} />
            Vendor Directory
          </button>
          <button 
            onClick={() => setActiveTab('assignments')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold transition-all ${activeTab === 'assignments' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <UserCheck size={14} />
            Vendor Assignments
          </button>
        </div>
      </div>

      {/* Directory Tab View */}
      {activeTab === 'directory' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
            <span className="text-xs font-semibold text-slate-400">Total Registered Vendors: {vendors.length}</span>
            {(user.role === 'Admin' || user.role === 'Event Manager') && (
              <button 
                onClick={() => { resetVendor(); setIsEditing(false); setShowVendorModal(true); }}
                className="flex items-center gap-1 bg-violet-600 hover:bg-violet-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm"
              >
                <Plus size={14} /> Add Vendor Profile
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {vendors.length === 0 ? (
              <div className="col-span-3 bg-white dark:bg-slate-800 p-10 rounded-2xl border text-center text-slate-400 text-xs">
                No vendors cataloged yet in directory.
              </div>
            ) : (
              vendors.map(v => (
                <div key={v._id} className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-400 px-2 py-0.5 rounded-full text-[9px] font-bold">
                        {v.category}
                      </span>
                      <h4 className="text-[10px] text-slate-400 font-bold truncate max-w-[120px]">{v.companyName}</h4>
                    </div>
                    <h3 className="font-bold text-sm mt-3">{v.name}</h3>
                    <p className="text-slate-400 text-[11px] mt-1">{v.serviceDescription || 'No description logged.'}</p>
                    <div className="text-[10px] text-slate-500 mt-4 space-y-1">
                      <p><strong>Email:</strong> {v.email}</p>
                      <p><strong>Phone:</strong> {v.phone}</p>
                      <p><strong>Address:</strong> {v.address}</p>
                    </div>
                  </div>

                  {(user.role === 'Admin' || user.role === 'Event Manager') && (
                    <div className="flex justify-end gap-2 pt-3 mt-4 border-t border-slate-50 dark:border-slate-700/50">
                      <button onClick={() => onEditVendor(v)} className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20 rounded-lg">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => onDeleteVendor(v._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Assignments Tab View */}
      {activeTab === 'assignments' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-500">Filter Event Booking:</label>
              <select 
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="bg-slate-100 dark:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-xl border-none outline-none w-60 text-slate-800 dark:text-slate-200"
              >
                <option value="">Choose event...</option>
                {events.map(e => (
                  <option key={e._id} value={e._id}>{e.name}</option>
                ))}
              </select>
            </div>
            
            {selectedEventId && (user.role === 'Admin' || user.role === 'Event Manager') && (
              <button 
                onClick={() => { resetAssign(); setShowAssignModal(true); }}
                className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold"
              >
                <Plus size={14} /> Assign Vendor
              </button>
            )}
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              <h3 className="font-bold text-sm">Assigned Vendors & Services</h3>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-slate-400 text-[10px] font-bold uppercase border-b border-slate-100 dark:border-slate-700">
                    <th className="px-6 py-3">Vendor / Company</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Assigned Service description</th>
                    <th className="px-6 py-3">Phone</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
                  {assignments.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-8 text-slate-400">No vendor assignments booked yet for this event.</td>
                    </tr>
                  ) : (
                    assignments.map(ass => (
                      <tr key={ass._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/10">
                        <td className="px-6 py-3">
                          <p className="font-bold">{ass.vendor?.name}</p>
                          <p className="text-[10px] text-slate-400">{ass.vendor?.companyName}</p>
                        </td>
                        <td className="px-6 py-3">
                          <span className="bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full text-[10px] font-bold text-slate-600 dark:text-slate-300">
                            {ass.vendor?.category}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-slate-500 dark:text-slate-400">{ass.assignedService}</td>
                        <td className="px-6 py-3 text-slate-400">{ass.vendor?.phone}</td>
                        <td className="px-6 py-3 text-right flex justify-end gap-1.5">
                          <button onClick={() => onRemoveAssignment(ass._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg">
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
        </div>
      )}

      {/* CREATE VENDOR PROFILE MODAL */}
      {showVendorModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50">
            <div className="h-14 border-b border-slate-100 dark:border-slate-700 px-6 flex justify-between items-center">
              <h3 className="font-bold text-sm">{isEditing ? 'Modify Vendor Profile' : 'Catalog New Vendor'}</h3>
              <button onClick={() => setShowVendorModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleVendorSubmit(onSaveVendor)} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Vendor Contact Name</label>
                  <input type="text" {...regVendor('name', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. John Doe" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 font-sans">Company Name</label>
                  <input type="text" {...regVendor('companyName', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" placeholder="e.g. Elegant Florals Co." />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Category</label>
                  <select {...regVendor('category', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs">
                    <option value="">Select...</option>
                    {vendorCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Phone Number</label>
                  <input type="text" {...regVendor('phone', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Email Address</label>
                  <input type="email" {...regVendor('email', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Office Address</label>
                  <input type="text" {...regVendor('address', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Service & Offer Description</label>
                <textarea {...regVendor('serviceDescription')} rows="2" className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs resize-none" placeholder="Provide background..."></textarea>
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowVendorModal(false)} className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 py-2 rounded-xl font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2 rounded-xl font-bold text-xs shadow-lg shadow-violet-500/20">
                  {isEditing ? 'Save Changes' : 'Catalog Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN VENDOR MODAL */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50">
            <div className="h-14 border-b border-slate-100 dark:border-slate-700 px-6 flex justify-between items-center">
              <h3 className="font-bold text-sm">Assign Vendor to Event</h3>
              <button onClick={() => setShowAssignModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleAssignSubmit(onAssignVendor)} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Select Vendor Partner</label>
                <select {...regAssign('vendor', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs">
                  <option value="">Choose vendor...</option>
                  {vendors.map(v => (
                    <option key={v._id} value={v._id}>{v.companyName} ({v.category})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Assigned Service Details</label>
                <textarea {...regAssign('assignedService', { required: true })} rows="3" className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs resize-none" placeholder="Provide service descriptions (e.g. Multicuisine buffet setup for 250 guests including refreshments)"></textarea>
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowAssignModal(false)} className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 py-2 rounded-xl font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2 rounded-xl font-bold text-xs shadow-lg shadow-violet-500/20">
                  Book Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default VendorManagement;
