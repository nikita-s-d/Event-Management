import React, { useState } from 'react';
import { useAuth, API_BASE_URL } from '../context/AuthContext';
import { useForm } from 'react-hook-form';
import { User, Lock, Save, RotateCcw } from 'lucide-react';

const SettingsModule = () => {
  const { user, updateProfile, changePassword } = useAuth();
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');

  const { register: regProfile, handleSubmit: handleProfileSubmit, reset: resetProfile } = useForm({
    defaultValues: {
      name: user?.name,
      email: user?.email,
      phone: user?.phone
    }
  });

  const { register: regPass, handleSubmit: handlePassSubmit, watch, reset: resetPass, formState: { errors } } = useForm();
  const newPasswordVal = watch('newPassword');

  const onUpdateProfile = async (data) => {
    setProfileMsg('');
    setProfileErr('');
    
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('email', data.email);
    formData.append('phone', data.phone);
    
    const fileInput = document.getElementById('profile-img-input');
    if (fileInput && fileInput.files[0]) {
      formData.append('profileImage', fileInput.files[0]);
    }

    try {
      await updateProfile(formData);
      setProfileMsg('Profile updated successfully!');
      // Reset image input value
      if (fileInput) fileInput.value = '';
    } catch (error) {
      setProfileErr(error.response?.data?.message || 'Failed to update profile settings.');
    }
  };

  const onUpdatePassword = async (data) => {
    setPassMsg('');
    setPassErr('');
    try {
      await changePassword(data.currentPassword, data.newPassword);
      setPassMsg('Password changed successfully!');
      resetPass();
    } catch (error) {
      setPassErr(error.response?.data?.message || 'Current password might be incorrect.');
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      {/* Profile Settings form */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/50 p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-3 mb-5">
            <User className="text-violet-600" size={18} />
            <h3 className="font-bold text-sm">Profile Settings</h3>
          </div>

          {profileMsg && <div className="mb-4 bg-emerald-500/10 text-emerald-600 text-xs px-4 py-2 rounded-xl text-center font-semibold">{profileMsg}</div>}
          {profileErr && <div className="mb-4 bg-red-500/10 text-red-500 text-xs px-4 py-2 rounded-xl text-center font-semibold">{profileErr}</div>}

          <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-4 text-xs">
            
            {/* Avatar upload */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1.5">Avatar Image</label>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-violet-600/10 border border-violet-500/20 text-violet-600 flex items-center justify-center font-bold text-lg overflow-hidden">
                  {user?.profileImage ? (
                    <img src={`${API_BASE_URL}${user.profileImage}`} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    user?.name?.charAt(0).toUpperCase()
                  )}
                </div>
                <input 
                  type="file" 
                  id="profile-img-input"
                  accept="image/*"
                  className="text-xs bg-slate-100 dark:bg-slate-700 px-3 py-1.5 rounded-lg border-none outline-none cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">Full Name</label>
              <input type="text" {...regProfile('name', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">Email Address</label>
              <input type="email" {...regProfile('email', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">Phone Number</label>
              <input type="text" {...regProfile('phone', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
            </div>

            <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
              <button 
                type="button" 
                onClick={(e) => { e.preventDefault(); resetProfile(); }}
                className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-500 py-2 rounded-xl font-bold flex justify-center items-center gap-1"
              >
                <RotateCcw size={14} /> Reset
              </button>
              <button 
                type="submit" 
                className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2 rounded-xl font-bold flex justify-center items-center gap-1 shadow-md shadow-violet-500/10"
              >
                <Save size={14} /> Save Profile
              </button>
            </div>

          </form>
        </div>
      </div>

      {/* Password settings form */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/50 p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-3 mb-5">
            <Lock className="text-violet-600" size={18} />
            <h3 className="font-bold text-sm">Security & Password</h3>
          </div>

          {passMsg && <div className="mb-4 bg-emerald-500/10 text-emerald-600 text-xs px-4 py-2 rounded-xl text-center font-semibold">{passMsg}</div>}
          {passErr && <div className="mb-4 bg-red-500/10 text-red-500 text-xs px-4 py-2 rounded-xl text-center font-semibold">{passErr}</div>}

          <form onSubmit={handlePassSubmit(onUpdatePassword)} className="space-y-4 text-xs">
            
            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">Current Password</label>
              <input type="password" {...regPass('currentPassword', { required: true })} className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">New Password</label>
              <input 
                type="password" 
                {...regPass('newPassword', { 
                  required: 'New Password is required',
                  minLength: { value: 6, message: 'Password must be 6+ characters' }
                })} 
                className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" 
              />
              {errors.newPassword && <span className="text-[10px] text-red-400 mt-1 block">{errors.newPassword.message}</span>}
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">Confirm New Password</label>
              <input 
                type="password" 
                {...regPass('confirmNewPassword', { 
                  required: 'Please confirm password',
                  validate: value => value === newPasswordVal || 'Passwords do not match'
                })} 
                className="w-full bg-slate-100 dark:bg-slate-700 rounded-xl px-4 py-2 border-none outline-none text-xs" 
              />
              {errors.confirmNewPassword && <span className="text-[10px] text-red-400 mt-1 block">{errors.confirmNewPassword.message}</span>}
            </div>

            <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
              <button 
                type="submit" 
                className="w-full bg-violet-600 hover:bg-violet-500 text-white py-2.5 rounded-xl font-bold flex justify-center items-center gap-1 shadow-md shadow-violet-500/10"
              >
                <Save size={14} /> Change Password
              </button>
            </div>

          </form>
        </div>
      </div>

    </div>
  );
};

export default SettingsModule;
