import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useForm } from 'react-hook-form';

const Register = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm();
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const password = watch('password');

  const onSubmit = async (data) => {
    setServerError('');
    setLoading(true);
    try {
      await registerUser(data.name, data.email, data.phone, data.password, data.role);
      navigate('/');
    } catch (error) {
      setServerError(error.response?.data?.message || 'Registration failed. Email might be in use.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = (e) => {
    e.preventDefault();
    reset();
    setServerError('');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background blobs for premium glassmorphism effect */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-violet-600/30 rounded-full filter blur-[80px]" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-600/30 rounded-full filter blur-[80px]" />

      <div className="w-full max-w-lg bg-slate-800/80 border border-slate-700/50 backdrop-blur-xl rounded-3xl shadow-2xl p-8 z-10 my-8">
        
        {/* Branding header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black bg-gradient-to-r from-violet-400 to-indigo-300 bg-clip-text text-transparent">
            Join MemoEvents
          </h1>
          <p className="text-slate-400 text-xs mt-2">Create your professional profile today</p>
        </div>

        {serverError && (
          <div className="mb-4 bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-2.5 rounded-xl text-center">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-slate-300 text-xs font-semibold mb-2">Full Name</label>
              <input
                type="text"
                {...register('name', { required: 'Full Name is required' })}
                className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                placeholder="e.g. Alice Smith"
              />
              {errors.name && <span className="text-[10px] text-red-400 mt-1 block">{errors.name.message}</span>}
            </div>

            {/* Email */}
            <div>
              <label className="block text-slate-300 text-xs font-semibold mb-2">Email Address</label>
              <input
                type="email"
                {...register('email', { 
                  required: 'Email is required',
                  pattern: { value: /^\S+@\S+$/i, message: 'Invalid email address' }
                })}
                className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                placeholder="e.g. alice@gmail.com"
              />
              {errors.email && <span className="text-[10px] text-red-400 mt-1 block">{errors.email.message}</span>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Phone Number */}
            <div>
              <label className="block text-slate-300 text-xs font-semibold mb-2">Phone Number</label>
              <input
                type="text"
                {...register('phone', { required: 'Phone Number is required' })}
                className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                placeholder="e.g. 555-0199"
              />
              {errors.phone && <span className="text-[10px] text-red-400 mt-1 block">{errors.phone.message}</span>}
            </div>

            {/* Role selection */}
            <div>
              <label className="block text-slate-300 text-xs font-semibold mb-2">Select Role</label>
              <select
                {...register('role', { required: 'Please select a role' })}
                className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500 transition-colors"
              >
                <option value="">Choose Role...</option>
                <option value="Admin">Admin</option>
                <option value="Event Manager">Event Manager</option>
                <option value="Client">Client</option>
                <option value="Vendor">Vendor</option>
              </select>
              {errors.role && <span className="text-[10px] text-red-400 mt-1 block">{errors.role.message}</span>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Password */}
            <div>
              <label className="block text-slate-300 text-xs font-semibold mb-2">Password</label>
              <input
                type="password"
                {...register('password', { 
                  required: 'Password is required',
                  minLength: { value: 6, message: 'Password must be at least 6 characters' }
                })}
                className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                placeholder="••••••"
              />
              {errors.password && <span className="text-[10px] text-red-400 mt-1 block">{errors.password.message}</span>}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-slate-300 text-xs font-semibold mb-2">Confirm Password</label>
              <input
                type="password"
                {...register('confirmPassword', { 
                  required: 'Please confirm your password',
                  validate: value => value === password || 'Passwords do not match'
                })}
                className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                placeholder="••••••"
              />
              {errors.confirmPassword && <span className="text-[10px] text-red-400 mt-1 block">{errors.confirmPassword.message}</span>}
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            {/* Reset Button */}
            <button
              onClick={handleReset}
              className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 font-semibold text-sm py-3 rounded-xl transition-all"
            >
              Reset
            </button>
            {/* Register Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-sm py-3 rounded-xl transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Register'}
            </button>
          </div>
        </form>

        <div className="text-center mt-6 text-xs text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="text-violet-400 hover:text-violet-300 font-semibold">
            Login
          </Link>
        </div>

      </div>
    </div>
  );
};

export default Register;
