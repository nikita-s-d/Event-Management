import React, { useEffect, useState } from 'react';
import { useAuth, API_BASE_URL } from '../context/AuthContext';
import { Upload, FileText, Download, Eye, Trash2, Calendar, User, X } from 'lucide-react';

const DocumentManagement = () => {
  const { api } = useAuth();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [documents, setDocuments] = useState([]);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchEvents = async () => {
    try {
      const res = await api.get('/events');
      setEvents(res.data);
      if (res.data.length > 0) {
        setSelectedEventId(res.data[0]._id);
      }
    } catch (error) {
      console.error('Failed to load events:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async () => {
    if (!selectedEventId) return;
    try {
      const res = await api.get(`/documents/event/${selectedEventId}`);
      setDocuments(res.data);
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [selectedEventId]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) return alert('Please select a file to upload');

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('event', selectedEventId);

    try {
      await api.post('/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setFile(null);
      // Reset input element
      document.getElementById('file-upload-input').value = '';
      fetchDocuments();
    } catch (error) {
      alert(error.response?.data?.message || 'File upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleView = (filePath) => {
    window.open(`${API_BASE_URL}${filePath}`, '_blank');
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      try {
        await api.delete(`/documents/${id}`);
        fetchDocuments();
      } catch (error) {
        console.error('Failed to delete document:', error);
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
      
      {/* Event selection header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
        <div>
          <h1 className="text-xl font-black">Document Repository</h1>
          <p className="text-xs text-slate-400 mt-1">Upload event layouts, service contracts, guest lists, and print layouts</p>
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

      {selectedEventId && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* List of Mapped files (2 columns) */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              <h3 className="font-bold text-sm">Stored Documents</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-slate-400 text-[10px] font-bold uppercase border-b border-slate-100 dark:border-slate-700">
                    <th className="px-6 py-3">File Name</th>
                    <th className="px-6 py-3">Uploaded By</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
                  {documents.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="text-center py-8 text-slate-400">No documents cataloged yet for this event.</td>
                    </tr>
                  ) : (
                    documents.map((doc) => (
                      <tr key={doc._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/10">
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                            <FileText size={16} className="text-violet-600" />
                            <span className="truncate max-w-[180px]">{doc.fileName}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3 text-slate-500 dark:text-slate-400 font-bold">
                          <span className="flex items-center gap-1"><User size={12} /> {doc.uploadedBy?.name}</span>
                        </td>
                        <td className="px-6 py-3 text-slate-400">
                          <span className="flex items-center gap-1"><Calendar size={12} /> {new Date(doc.uploadDate).toLocaleDateString()}</span>
                        </td>
                        <td className="px-6 py-3 text-right flex justify-end gap-1.5">
                          <button onClick={() => handleView(doc.filePath)} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-lg" title="Preview File">
                            <Eye size={14} />
                          </button>
                          <button onClick={() => handleView(doc.filePath)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 rounded-lg" title="Download">
                            <Download size={14} />
                          </button>
                          <button onClick={() => handleDelete(doc._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg" title="Delete">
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

          {/* Upload card (1 column) */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/50 p-6 shadow-sm h-fit">
            <h3 className="font-bold text-sm mb-4">Upload New File</h3>
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              
              {/* File upload drag input container */}
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center cursor-pointer hover:border-violet-500/50 transition-colors relative">
                <input 
                  type="file" 
                  id="file-upload-input"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  accept=".pdf,.docx,.png,.jpg,.jpeg"
                />
                <div className="space-y-2 flex flex-col items-center">
                  <Upload size={28} className="text-violet-600" />
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block">
                    {file ? file.name : 'Click or Drag files here'}
                  </span>
                  <span className="text-[10px] text-slate-400 block">Supported formats: PDF, DOCX, PNG, JPG (Max 5MB)</span>
                </div>
              </div>

              <button 
                type="submit"
                disabled={uploading || !file}
                className="w-full bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs py-2.5 rounded-xl transition-all shadow-md shadow-violet-500/10 disabled:opacity-50"
              >
                {uploading ? 'Uploading...' : 'Upload File'}
              </button>

            </form>
          </div>

        </div>
      )}

    </div>
  );
};

export default DocumentManagement;
