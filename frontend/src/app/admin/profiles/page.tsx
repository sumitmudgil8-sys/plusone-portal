'use client';

import { useEffect, useState, useRef } from 'react';
import { api, getAdminToken, setAdminToken } from '@/lib/api';
import { Profile } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const token = getAdminToken();
    if (token) setAdminToken(token);
    fetchProfiles();
  }, []);

  async function fetchProfiles() {
    setLoading(true);
    try {
      const { data } = await api.get('/api/admin/profiles');
      setProfiles(data.profiles);
    } finally {
      setLoading(false);
    }
  }

  async function deleteProfile(id: string) {
    if (!confirm('Delete this profile and all images?')) return;
    await api.delete(`/api/admin/profiles/${id}`);
    fetchProfiles();
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-start justify-between mb-10">
        <div>
          <p className="text-gold text-xs tracking-[0.3em] uppercase font-sans mb-2">Manage</p>
          <h1 className="font-serif text-4xl text-ivory font-light">Profiles</h1>
          <div className="gold-divider w-24 mt-4" />
        </div>
        <button
          onClick={() => { setEditingProfile(null); setShowCreate(true); }}
          className="px-6 py-3 text-xs font-sans tracking-widest uppercase"
          style={{ background: 'linear-gradient(135deg, #C6A75A, #A8893A)', color: '#1C1C1C', fontWeight: 600 }}
        >
          + Add Profile
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1,2,3].map(i => <div key={i} className="skeleton h-64" style={{ borderRadius: '2px' }} />)}
        </div>
      ) : profiles.length === 0 ? (
        <div className="text-center py-20 text-ivory/40 font-sans">
          No profiles yet. Create your first companion profile.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {profiles.map(profile => (
            <div
              key={profile.id}
              className="border border-ivory/10 hover:border-gold/25 transition-all duration-300 overflow-hidden"
              style={{ background: 'linear-gradient(135deg, #1e1e1e, #1a1a1a)', borderRadius: '2px' }}
            >
              {/* Image preview */}
              <div className="relative bg-charcoal-mid" style={{ paddingTop: '65%' }}>
                {profile.images[0] ? (
                  <img
                    src={`${API_URL}/api/images/admin/${profile.images[0].id}`}
                    alt={profile.name}
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-ivory/20">
                    <span className="text-4xl">◎</span>
                  </div>
                )}
                <div className="absolute top-3 right-3 bg-charcoal/80 px-2 py-1 text-xs font-sans text-ivory/60">
                  {profile.images.length} {profile.images.length === 1 ? 'photo' : 'photos'}
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-start justify-between mb-1">
                  <h3 className="font-serif text-xl text-ivory font-light">{profile.name}</h3>
                  <span className="text-gold text-sm font-sans">{profile.age}</span>
                </div>
                <p className="text-ivory/40 text-xs font-sans mb-2">{profile.location}</p>
                <p className="text-ivory/60 text-sm font-sans leading-relaxed line-clamp-2 mb-4">{profile.bio}</p>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-sans text-gold/60 border border-gold/20 px-2 py-1">{profile.availability}</span>
                  <div className="flex gap-3">
                    <button
                      onClick={() => { setEditingProfile(profile); setShowCreate(true); }}
                      className="text-gold/70 text-xs font-sans hover:text-gold transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteProfile(profile.id)}
                      className="text-red-400/60 text-xs font-sans hover:text-red-400 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {showCreate && (
        <ProfileFormModal
          profile={editingProfile}
          onClose={() => setShowCreate(false)}
          onSaved={() => { setShowCreate(false); fetchProfiles(); }}
        />
      )}
    </div>
  );
}

function ProfileFormModal({
  profile, onClose, onSaved
}: {
  profile: Profile | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(profile?.name || '');
  const [age, setAge] = useState(String(profile?.age || ''));
  const [location, setLocation] = useState(profile?.location || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [availability, setAvailability] = useState(profile?.availability || 'Available');
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('age', age);
      formData.append('location', location);
      formData.append('bio', bio);
      formData.append('availability', availability);
      files.forEach(f => formData.append('images', f));

      if (profile) {
        await api.put(`/api/admin/profiles/${profile.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        await api.post('/api/admin/profiles', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }
      onSaved();
    } catch (err) {
      alert('Failed to save profile');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-lg animate-slide-up"
        style={{
          background: '#1a1a1a',
          border: '1px solid rgba(198,167,90,0.3)',
          borderRadius: '2px',
          padding: '40px',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        <h2 className="font-serif text-2xl text-ivory font-light mb-6">
          {profile ? 'Edit Profile' : 'New Profile'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { label: 'Name', val: name, set: setName, type: 'text' },
            { label: 'Age', val: age, set: setAge, type: 'number' },
            { label: 'Location', val: location, set: setLocation, type: 'text' },
          ].map(({ label, val, set, type }) => (
            <div key={label}>
              <label className="block text-xs text-gold tracking-widest uppercase mb-2 font-sans">{label}</label>
              <input
                type={type}
                value={val}
                onChange={e => set(e.target.value)}
                required
                className="input-gold w-full bg-transparent border border-ivory/20 px-4 py-3 text-ivory text-sm font-sans rounded-none"
              />
            </div>
          ))}

          <div>
            <label className="block text-xs text-gold tracking-widest uppercase mb-2 font-sans">Bio</label>
            <textarea
              value={bio}
              onChange={e => setBio(e.target.value)}
              rows={3}
              required
              className="input-gold w-full bg-transparent border border-ivory/20 px-4 py-3 text-ivory text-sm font-sans rounded-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs text-gold tracking-widest uppercase mb-2 font-sans">Availability</label>
            <select
              value={availability}
              onChange={e => setAvailability(e.target.value)}
              className="input-gold w-full bg-charcoal-light border border-ivory/20 px-4 py-3 text-ivory text-sm font-sans rounded-none"
            >
              {['Available', 'Limited Availability', 'By Appointment', 'Unavailable'].map(o => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-gold tracking-widest uppercase mb-2 font-sans">
              Photos {profile ? '(upload to replace)' : ''}
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              onChange={e => setFiles(Array.from(e.target.files || []))}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full py-3 border border-dashed border-ivory/20 text-ivory/40 text-sm font-sans hover:border-gold/40 hover:text-gold/60 transition-all"
            >
              {files.length > 0 ? `${files.length} file(s) selected` : 'Click to select images'}
            </button>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button" onClick={onClose}
              className="flex-1 py-3 border border-ivory/20 text-ivory/60 text-xs font-sans tracking-widest uppercase hover:border-ivory/40 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit" disabled={saving}
              className="flex-1 py-3 text-xs font-sans tracking-widest uppercase transition-all disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #C6A75A, #A8893A)', color: '#1C1C1C', fontWeight: 600 }}
            >
              {saving ? 'Saving...' : profile ? 'Update Profile' : 'Create Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
