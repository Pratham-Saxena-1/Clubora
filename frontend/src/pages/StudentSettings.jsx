import { useState, useRef, useEffect } from 'react';
import { Upload, Save, AlertTriangle } from 'lucide-react';
import StudentPageHeader from '../components/StudentPageHeader';
import HostModal from '../components/HostModal';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { assetUrl } from '../data/studentDashboard';
import { MAX_UPLOAD_BYTES } from '../utils/formSubmission';

function StudentSettings() {
  const { user, logout, updateUser } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    regNumber: '',
    branch: '',
    profilePic: '',
  });

  const [photoName, setPhotoName] = useState('Recommended: 200x200px JPG or PNG');
  const fileInputRef = useRef(null);
  const { addToast } = useToast();

  const [manageModalOpen, setManageModalOpen] = useState(false);
  const [manageTab, setManageTab] = useState('password');
  const [pwEmail, setPwEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [delEmail, setDelEmail] = useState('');
  const [delPassword, setDelPassword] = useState('');
  const [delConfirm, setDelConfirm] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await api.get(`/users/${user.id}`);
        setFormData(prev => ({
          ...prev,
          name: data.name || '',
          email: data.email || '',
          regNumber: data.settings?.regNumber || '',
          branch: data.settings?.branch || '',
          profilePic: data.profilePic || '',
        }));
      } catch (err) {
        addToast('Failed to load profile data', 'error');
      }
    };
    if (user?.id) fetchProfile();
  }, [user, addToast]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > MAX_UPLOAD_BYTES) {
        addToast('Profile photo exceeds the 5 MB limit.', 'error');
        e.target.value = '';
        return;
      }
      setPhotoName(file.name);

      const formData = new FormData();
      formData.append('profilePic', file);

      try {
        const res = await api.post(`/users/${user.id}/profile-pic`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setFormData(prev => ({ ...prev, profilePic: res.data.profilePic }));
        if (updateUser) updateUser({ profilePic: res.data.profilePic });
        addToast('Profile photo updated successfully!', 'success');
      } catch (err) {
        addToast(err.response?.data?.error?.message || 'Failed to update photo', 'error');
      }
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/users/${user.id}`, {
        name: formData.name,
        settings: {
          regNumber: formData.regNumber,
          branch: formData.branch,
        }
      });
      if (updateUser) updateUser({ name: formData.name });
      addToast('Student profile settings saved successfully!', 'success');
    } catch (err) {
      addToast('Failed to save settings', 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/users/${user.id}/password`, {
        email: pwEmail.trim(), currentPassword: e.currentTarget.elements.currentPassword.value, newPassword
      });
      addToast('Password changed successfully', 'success');
      setManageModalOpen(false);
      setPwEmail('');
      setNewPassword('');
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to change password', 'error');
    }
  };

  const handleDeleteSubmit = async (e) => {
    e.preventDefault();
    if (delConfirm !== 'DELETE THIS ACCOUNT FOR ME') {
      return addToast('Please type the exact confirmation phrase.', 'error');
    }
    const normalizedEmail = delEmail.trim().toLowerCase();
    if (!normalizedEmail || normalizedEmail !== (user?.email || '').toLowerCase()) {
      return addToast('Please enter the email address of your signed-in account.', 'error');
    }
    try {
      await api.delete(`/users/${user.id}`, {
        data: { email: normalizedEmail, password: delPassword }
      });
      addToast('Account deleted successfully', 'success');
      logout();
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Invalid credentials or failed to delete account', 'error');
    }
  };

  return (
    <div className="host-settings">
      <StudentPageHeader
        title={<>Student Profile &amp; <em>Settings</em></>}
        subtitle="Manage your personal details, academic information, and account security."
      />

      <form className="host-settings__form" onSubmit={handleSave}>
        <section className="host-settings__card">
          <h2 className="host-settings__card-title">Profile Information</h2>

          <div className="host-settings__photo-section">
            <div className="host-settings__photo-preview">
              {formData.profilePic ? (
                <img src={assetUrl(formData.profilePic)} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
              ) : (
                <span className="host-settings__photo-initials">{formData.name ? formData.name.substring(0, 2).toUpperCase() : 'ST'}</span>
              )}
            </div>
            <div className="host-settings__photo-info">
              <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept="image/*" onChange={handleFileChange} />
              <button type="button" className="host-settings__upload-btn" onClick={handleUploadClick}>
                <Upload size={16} strokeWidth={2} />
                <span>Upload Photo</span>
              </button>
              <span className="host-settings__file-name">{photoName} · Max 5 MB</span>
            </div>
          </div>

          <div style={{ marginTop: 'var(--space-xl)' }} className="host-settings__fields">
            <div className="host-settings__field">
              <label className="host-settings__label">Full Name</label>
              <input
                type="text"
                className="host-settings__input"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="host-settings__field">
              <label className="host-settings__label">Email Address (Read-only)</label>
              <input
                type="email"
                className="host-settings__input"
                value={formData.email}
                readOnly
                style={{ opacity: 0.7 }}
              />
            </div>
            <div className="host-settings__field">
              <label className="host-settings__label">Registration Number</label>
              <input
                type="text"
                className="host-settings__input"
                value={formData.regNumber}
                onChange={(e) => setFormData({ ...formData, regNumber: e.target.value })}
              />
            </div>
            <div className="host-settings__field">
              <label className="host-settings__label">Branch / Division</label>
              <input
                type="text"
                className="host-settings__input"
                value={formData.branch}
                onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
              />
            </div>
          </div>
        </section>

        <button type="submit" className="host-settings__save-btn">
          <Save size={18} strokeWidth={2} />
          <span>Save Changes</span>
        </button>
      </form>

      <div style={{
        display: 'flex',
        justifyContent: 'flex-end',
        marginTop: '60px',
        paddingTop: '20px',
        borderTop: '1px solid var(--border)'
      }}>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            To update account click on <button type="button" onClick={() => setManageModalOpen(true)} className="body-link" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: '12px' }}>Manage Account</button>.
          </span>
        </div>
      </div>

      <HostModal
        isOpen={manageModalOpen}
        onClose={() => setManageModalOpen(false)}
        title="Manage Account"
      >
        <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
          <button
            type="button"
            onClick={() => setManageTab('password')}
            style={{ background: 'none', border: 'none', borderBottom: manageTab === 'password' ? '2px solid var(--accent)' : '2px solid transparent', paddingBottom: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: manageTab === 'password' ? '600' : '400', color: manageTab === 'password' ? 'var(--ink)' : 'var(--text-muted)' }}
          >
            Change Password
          </button>
          <button
            type="button"
            onClick={() => setManageTab('delete')}
            style={{ background: 'none', border: 'none', borderBottom: manageTab === 'delete' ? '2px solid var(--accent)' : '2px solid transparent', paddingBottom: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: manageTab === 'delete' ? '600' : '400', color: manageTab === 'delete' ? 'var(--ink)' : 'var(--text-muted)' }}
          >
            Delete Account
          </button>
        </div>

        {manageTab === 'password' && (
          <form onSubmit={handleChangePassword} autoComplete="off">
            <div className="host-modal__field">
              <label className="host-modal__label">Username (Email)</label>
              <input type="email" className="host-modal__input" value={pwEmail} onChange={e => setPwEmail(e.target.value)} required autoComplete="off" />
            </div>
            <div className="host-modal__field">
              <label htmlFor="current-password" className="host-modal__label">Current Password</label>
              <input id="current-password" name="currentPassword" className="host-modal__input"
                type="password" autoComplete="current-password" required />
            </div>
            <div className="host-modal__field">
              <label className="host-modal__label">New Password</label>
              <input type="password" className="host-modal__input" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={6} autoComplete="new-password" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button type="submit" className="host-modal__btn host-modal__btn--primary">Update Password</button>
            </div>
          </form>
        )}

        {manageTab === 'delete' && (
          <form onSubmit={handleDeleteSubmit} autoComplete="off">
            <div className="rc-status-banner" style={{ marginBottom: '16px' }}>
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              <span style={{ color: 'var(--text)', fontSize: '13px', fontWeight: '500' }}><strong>Warning:</strong> This action cannot be undone. All your data will be permanently deleted.</span>
            </div>
            <div className="host-modal__field">
              <label className="host-modal__label">Username (Email)</label>
              <input type="email" className="host-modal__input" value={delEmail} onChange={e => setDelEmail(e.target.value)} required autoComplete="off" />
            </div>
            <div className="host-modal__field">
              <label className="host-modal__label">Password</label>
              <input type="password" className="host-modal__input" value={delPassword} onChange={e => setDelPassword(e.target.value)} required autoComplete="new-password" />
            </div>
            <div className="host-modal__field">
              <label className="host-modal__label">To confirm, type "DELETE THIS ACCOUNT FOR ME"</label>
              <input type="text" className="host-modal__input" value={delConfirm} onChange={e => setDelConfirm(e.target.value)} required autoComplete="off" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button type="submit" className="host-modal__btn host-modal__btn--secondary">
                <AlertTriangle size={16} />
                Permanently Delete Account
              </button>
            </div>
          </form>
        )}
      </HostModal>
    </div>
  );
}

export default StudentSettings;
