import { useCallback, useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../api/client';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/useAuth';
import { formatDateTime, getInitials } from '../utils/format';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function ProfileForm({ profile, setProfile, updateFullName, setError, setSuccess, onUpdated }) {
  const [form, setForm] = useState({
    fullName: profile.fullName || '',
    phone: profile.phone || '',
    email: profile.email || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSavingProfile(true);

    try {
      const updated = await api.updateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
      });
      setProfile(updated);
      updateFullName(updated.fullName);
      setSuccess('Profile details updated successfully.');
      onUpdated?.();
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <form onSubmit={handleSaveProfile} className="form-stack">
      <div className="form-field">
        <label htmlFor="profileName">Full Name</label>
        <input
          id="profileName"
          type="text"
          value={form.fullName}
          onChange={handleChange('fullName')}
          required
          maxLength={150}
        />
      </div>

      <div className="form-field">
        <label htmlFor="profilePhone">Mobile Number</label>
        <input
          id="profilePhone"
          type="tel"
          value={form.phone}
          onChange={handleChange('phone')}
          required
          maxLength={30}
        />
      </div>

      <div className="form-field">
        <label htmlFor="profileEmail">Email Address</label>
        <input
          id="profileEmail"
          type="email"
          value={form.email}
          onChange={handleChange('email')}
          required
          maxLength={200}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={savingProfile}>
          {savingProfile ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}

function ChangePasswordCard({ onUpdated }) {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.changePassword(form);
      setSuccess(res?.message || 'Password changed successfully.');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      onUpdated?.();
    } catch (err) {
      setError(err.message || 'Failed to change password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <h2>Change Password</h2>
        <p className="muted">Update your login password anytime.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit} className="form-stack">
        <div className="form-field">
          <label htmlFor="currentPassword">Current Password</label>
          <PasswordInput
            id="currentPassword"
            placeholder="Enter current password"
            value={form.currentPassword}
            onChange={handleChange('currentPassword')}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="newPassword">New Password</label>
          <PasswordInput
            id="newPassword"
            placeholder="Minimum 6 characters"
            value={form.newPassword}
            onChange={handleChange('newPassword')}
            required
            minLength={6}
          />
        </div>

        <div className="form-field">
          <label htmlFor="confirmPassword">Confirm New Password</label>
          <PasswordInput
            id="confirmPassword"
            placeholder="Re-enter new password"
            value={form.confirmPassword}
            onChange={handleChange('confirmPassword')}
            required
            minLength={6}
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default function EmployeeProfilePage() {
  const { auth, updateFullName } = useAuth();
  const { profile, setProfile, profileLoading } = useOutletContext();

  const fileInputRef = useRef(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activity, setActivity] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  const loadActivity = useCallback(() => {
    api
      .getActivity(10)
      .then((items) => setActivity(items || []))
      .catch(() => {})
      .finally(() => setLoadingActivity(false));
  }, []);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const handlePhotoSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccess('');

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Unsupported image type. Please choose a JPG, PNG, WEBP, or GIF file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image size must not exceed 5 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploadingPhoto(true);
    try {
      const updated = await api.uploadProfilePicture(file);
      setProfile(updated);
      setSuccess('Profile picture updated successfully.');
      loadActivity();
    } catch (err) {
      setError(err.message || 'Failed to upload profile picture.');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeletePhoto = async () => {
    setError('');
    setSuccess('');
    setUploadingPhoto(true);
    try {
      const updated = await api.deleteProfilePicture();
      setProfile(updated);
      setSuccess('Profile picture removed.');
      loadActivity();
    } catch (err) {
      setError(err.message || 'Failed to remove profile picture.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (profileLoading || !profile) {
    return (
      <section className="card">
        <p className="muted">Loading profile...</p>
      </section>
    );
  }

  return (
    <div className="profile-grid">
      <div className="page-stack">
        <section className="card profile-photo-card">
          <div className="card-header">
            <h2>Profile Picture</h2>
            <p className="muted">Upload or update your profile photo.</p>
          </div>

          <div className="profile-avatar-wrap">
            <div className="avatar avatar-xl">
              {profile.profilePictureUrl ? (
                <img src={profile.profilePictureUrl} alt={profile.fullName} />
              ) : (
                <span>{getInitials(profile.fullName)}</span>
              )}
            </div>
            <div className="profile-meta">
              <strong>{profile.fullName}</strong>
              <span className="muted">{profile.email}</span>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.gif"
            className="hidden-input"
            onChange={handlePhotoSelected}
          />

          <div className="photo-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadingPhoto
                ? 'Uploading...'
                : profile.profilePictureUrl
                ? 'Change Picture'
                : 'Upload Picture'}
            </button>

            {profile.profilePictureUrl && (
              <button
                type="button"
                className="btn btn-danger"
                disabled={uploadingPhoto}
                onClick={handleDeletePhoto}
              >
                Remove
              </button>
            )}
          </div>
          <p className="muted small-note">Supported formats: JPG, PNG, WEBP, GIF (max 5 MB).</p>
        </section>

        <section className="card account-info-card">
          <div className="card-header">
            <h2>Account &amp; Access</h2>
          </div>
          <dl className="meta-list">
            <div>
              <dt>Employee ID</dt>
              <dd>#{profile.id}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>
                <span className="role-pill">{auth?.role || 'Employee'}</span>
              </dd>
            </div>
            <div>
              <dt>Member Since</dt>
              <dd>{formatDateTime(profile.createdAt)}</dd>
            </div>
            <div>
              <dt>Last Updated</dt>
              <dd>{formatDateTime(profile.updatedAt)}</dd>
            </div>
          </dl>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Recent Activity</h2>
            <p className="muted">Audit trail of your account actions.</p>
          </div>
          {loadingActivity ? (
            <p className="muted">Loading activity...</p>
          ) : activity.length === 0 ? (
            <p className="muted">No recent activity recorded yet.</p>
          ) : (
            <ul className="activity-list">
              {activity.map((item) => (
                <li key={item.id} className="activity-item">
                  <div className="activity-dot" />
                  <div className="activity-body">
                    <strong>{item.action}</strong>
                    {item.details && <span className="muted">{item.details}</span>}
                    <span className="note-timestamp">{formatDateTime(item.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="page-stack">
        <section className="card">
          <div className="card-header">
            <h2>My Profile Details</h2>
            <p className="muted">
              Name, mobile, and email registered by Admin. You can review or update them here.
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <ProfileForm
            key={`${profile.id}-${profile.updatedAt || ''}`}
            profile={profile}
            setProfile={setProfile}
            updateFullName={updateFullName}
            setError={setError}
            setSuccess={setSuccess}
            onUpdated={loadActivity}
          />
        </section>

        <ChangePasswordCard onUpdated={loadActivity} />
      </div>
    </div>
  );
}
