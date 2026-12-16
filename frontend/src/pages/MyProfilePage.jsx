import React, { useState } from 'react';
import { User, Lock, Save, Upload } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { resolveMediaUrl } from '../utils/formatters';
import api from '../services/api';

export default function MyProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [uploading, setUploading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    try {
      const { data } = await api.post('/student/upload-avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data?.data?.url) {
        setAvatar(data.data.url);
        toast.success('Profile photo uploaded!');
      }
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/student/profile', { name, phone, avatar });
      await refreshUser();
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/student/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password changed successfully!');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Incorrect current password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <>
      <SEOHead title="My Student Profile" />

      <div className="space-y-7">
        {/* Profile Details Form */}
        <form onSubmit={handleProfileSave} className="card-premium p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
            <User className="w-5 h-5 text-primary" />
            <h2 className="text-lg sm:text-xl font-bold text-dark">Personal Information</h2>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {avatar ? (
              <img
                src={resolveMediaUrl(avatar)}
                alt={name}
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-primary/10 text-primary font-extrabold text-2xl flex items-center justify-center uppercase">
                {name?.charAt(0) || 'S'}
              </div>
            )}
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-dark hover:border-primary cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-primary" />
                {uploading ? 'Uploading...' : 'Upload Profile Image'}
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
              <p className="text-[11px] text-slate-400">JPG, PNG or WebP up to 2MB</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-premium">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-premium"
              />
            </div>
            <div>
              <label className="label-premium">Email Address (Verified)</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="input-premium bg-slate-50 text-slate-500 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="label-premium">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-premium"
              />
            </div>
          </div>

          <button type="submit" disabled={savingProfile} className="btn-primary text-sm">
            <Save className="w-4 h-4" />
            {savingProfile ? 'Saving Changes...' : 'Update Profile'}
          </button>
        </form>

        {/* Change Password Form */}
        <form onSubmit={handlePasswordChange} className="card-premium p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
            <Lock className="w-5 h-5 text-primary" />
            <h2 className="text-lg sm:text-xl font-bold text-dark">Change Password</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-premium">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-premium"
              />
            </div>
            <div>
              <label className="label-premium">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-premium"
              />
            </div>
            <div>
              <label className="label-premium">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-premium"
              />
            </div>
          </div>

          <button type="submit" disabled={savingPassword} className="btn-secondary text-sm">
            {savingPassword ? 'Updating Password...' : 'Change Password'}
          </button>
        </form>
      </div>
    </>
  );
}
