import { useState, useEffect, useRef } from 'react';
import { Plus, Pencil, Camera, Trash2, Image as ImageIcon, X, Phone, Mail, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import HostPageHeader from '../components/HostPageHeader';
import LatticeLoader from '../components/LatticeLoader';
import HostModal from '../components/HostModal';
import { useToast } from '../context/ToastContext';
import { assetUrl } from '../data/studentDashboard';
import { MAX_GALLERY_FILES, MAX_UPLOAD_BYTES } from '../utils/formSubmission';
import api from '../api/axios';

function HostClubProfile() {
  const [clubInfo, setClubInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [pastEvents, setPastEvents] = useState([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditClubOpen, setIsEditClubOpen] = useState(false);
  const [isPastEventModalOpen, setIsPastEventModalOpen] = useState(false);
  const [galleryEvent, setGalleryEvent] = useState(null);
  const [expandedPhotoIndex, setExpandedPhotoIndex] = useState(null);
  const [memberDetails, setMemberDetails] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [eventThumbnailPreview, setEventThumbnailPreview] = useState(null);
  const [eventPhotos, setEventPhotos] = useState([]);
  const [eventPhotoPreviews, setEventPhotoPreviews] = useState([]);
  const [createLogoFile, setCreateLogoFile] = useState(null);
  const [createLogoPreview, setCreateLogoPreview] = useState('');
  const [logoUploading, setLogoUploading] = useState(false);
  const [isCreatingClub, setIsCreatingClub] = useState(false);
  const [isSavingClub, setIsSavingClub] = useState(false);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [isCreatingGallery, setIsCreatingGallery] = useState(false);
  const [logoFailed, setLogoFailed] = useState(null);
  const profileLogoInputRef = useRef(null);

  const { addToast } = useToast();

  useEffect(() => {
    return () => {
      if (createLogoPreview) URL.revokeObjectURL(createLogoPreview);
    };
  }, [createLogoPreview]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  useEffect(() => {
    return () => {
      if (eventThumbnailPreview) URL.revokeObjectURL(eventThumbnailPreview);
    };
  }, [eventThumbnailPreview]);

  useEffect(() => {
    const urls = eventPhotos.map(file => URL.createObjectURL(file));
    setEventPhotoPreviews(urls);
    return () => {
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [eventPhotos]);

  useEffect(() => {
    fetchClub();
  }, []);

  const fetchClub = async () => {
    setLoadError(false);
    try {
      const { data } = await api.get('/clubs/my-club');
      setClubInfo(data);

      const past = data.galleries || [];
      setPastEvents(past.map(g => ({
        id: g._id,
        title: g.title,
        date: g.date,
        thumbnailUrl: g.thumbnailUrl,
        images: g.images || []
      })));

    } catch (err) {
      if (err.response?.status === 404) {
        setClubInfo(null);
      } else {
        setLoadError(true);
        addToast('Failed to load club profile', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOnboardingLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast('Please select a valid image file for the club logo.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      addToast('Club logo exceeds the 5 MB size limit.', 'error');
      e.target.value = '';
      return;
    }
    if (createLogoPreview) URL.revokeObjectURL(createLogoPreview);
    setCreateLogoFile(file);
    setCreateLogoPreview(URL.createObjectURL(file));
  };

  const handleProfileLogoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !clubInfo?._id) return;
    if (!file.type.startsWith('image/')) {
      addToast('Please select a valid image file for the club logo.', 'error');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      addToast('Club logo exceeds the 5 MB size limit.', 'error');
      return;
    }
    const fd = new FormData();
    fd.append('logo', file);
    setLogoUploading(true);
    try {
      const { data } = await api.post(`/clubs/${clubInfo._id}/logo`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setClubInfo(data);
      setLogoFailed(null);
      addToast('Club logo updated successfully!', 'success');
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to upload club logo', 'error');
    } finally {
      setLogoUploading(false);
    }
  };

  const handleCreateClub = async (e) => {
    e.preventDefault();
    if (isCreatingClub) return;
    const formData = new FormData(e.target);
    const payload = Object.fromEntries(formData);
    delete payload.logo;
    payload.categories = payload.categories
      ? String(payload.categories).split(',').map(c => c.trim()).filter(Boolean)
      : [];

    setIsCreatingClub(true);
    try {
      const { data } = await api.post('/clubs', payload);
      let nextClub = data;
      if (createLogoFile && data?._id) {
        try {
          const logoFormData = new FormData();
          logoFormData.append('logo', createLogoFile);
          const { data: withLogo } = await api.post(`/clubs/${data._id}/logo`, logoFormData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
          nextClub = withLogo;
        } catch (logoErr) {
          addToast(logoErr.response?.data?.error?.message || 'Club created, but logo upload failed.', 'error');
        }
      }
      setClubInfo(nextClub);
      setCreateLogoFile(null);
      setCreateLogoPreview('');
      addToast('Club registered successfully!', 'success');
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Error creating club', 'error');
    } finally {
      setIsCreatingClub(false);
    }
  };

  const handleUpdateClub = async (e) => {
    e.preventDefault();
    if (isSavingClub || !clubInfo?._id) return;
    const formData = new FormData(e.target);
    const payload = {
      name: String(formData.get('name') || '').trim(),
      description: String(formData.get('description') || '').trim(),
      categories: String(formData.get('categories') || '').split(',').map(c => c.trim()).filter(Boolean),
      contactNumber: String(formData.get('contactNumber') || '').trim(),
      instagram: String(formData.get('instagram') || '').trim(),
    };
    const rawYear = String(formData.get('establishedYear') || '').trim();
    if (rawYear) {
      payload.establishedYear = Number(rawYear);
    }

    setIsSavingClub(true);
    try {
      const { data } = await api.put(`/clubs/${clubInfo._id}`, payload);
      setClubInfo(data);
      setIsEditClubOpen(false);
      addToast('Club profile updated successfully!', 'success');
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to update club profile', 'error');
    } finally {
      setIsSavingClub(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (isAddingMember) return;
    if (photoError) {
      addToast('Please resolve photo errors before submitting.', 'error');
      return;
    }

    const formData = new FormData(e.target);
    setIsAddingMember(true);
    try {
      const { data } = await api.post(`/clubs/${clubInfo._id}/team-members`, formData);
      setClubInfo(data);
      setIsModalOpen(false);
      setPhotoPreview(null);
      setPhotoError('');
      addToast('Team member added to hierarchy', 'success');
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to add member', 'error');
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleRemoveMember = async (memberId, e) => {
    e?.stopPropagation();
    if (!window.confirm('Are you sure you want to remove this member?')) return;
    try {
      const { data } = await api.delete(`/clubs/${clubInfo._id}/team-members/${memberId}`);
      setClubInfo(data);
      if (memberDetails && memberDetails._id === memberId) setMemberDetails(null);
      addToast('Team member removed', 'success');
    } catch (err) {
      addToast('Failed to remove member', 'error');
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
        if (file.size > MAX_UPLOAD_BYTES) {
          setPhotoPreview(null);
          setPhotoError('Photo exceeds the 5 MB size limit.');
        } else if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
          setPhotoPreview(URL.createObjectURL(file));
          setPhotoError('');
        } else {
          setPhotoPreview(null);
          setPhotoError('Invalid format. Only JPEG/JPG allowed.');
        }
      } else {
        setPhotoPreview(null);
        setPhotoError('');
      }
    };

    const handleEventThumbnailChange = (e) => {
      const file = e.target.files[0];
      if (file && file.size > MAX_UPLOAD_BYTES) {
        addToast('Cover thumbnail exceeds the 5 MB limit.', 'error');
        e.target.value = '';
        setEventThumbnailPreview(null);
        return;
      }
      if (file && file.type.startsWith('image/')) {
        setEventThumbnailPreview(URL.createObjectURL(file));
      } else {
        setEventThumbnailPreview(null);
      }
    };

    const handleEventPhotosChange = (e) => {
      const files = Array.from(e.target.files);
      const oversized = files.filter(f => f.size > MAX_UPLOAD_BYTES);
      if (oversized.length > 0) {
        addToast(`${oversized.length} photo(s) exceed the 5 MB size limit and were skipped.`, 'error');
      }
      const validFiles = files.filter(f => f.type.startsWith('image/') && f.size <= MAX_UPLOAD_BYTES);
      if (validFiles.length > 0) {
        setEventPhotos(prev => {
          const combined = [...prev, ...validFiles];
          if (combined.length > MAX_GALLERY_FILES) {
            addToast(`Maximum ${MAX_GALLERY_FILES} gallery photos allowed per upload.`, 'error');
            return combined.slice(0, MAX_GALLERY_FILES);
          }
          return combined;
        });
      }
      e.target.value = null;
    };

    const removeEventPhoto = (index) => {
      setEventPhotos(prev => prev.filter((_, i) => i !== index));
    };

    const openGallery = (evt) => {
      setGalleryEvent(evt);
      setExpandedPhotoIndex(null);
    };

    const handleUploadMore = async (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      if (files.length > MAX_GALLERY_FILES) {
        addToast(`You can upload at most ${MAX_GALLERY_FILES} photos at once (max 5 MB each).`, 'error');
        e.target.value = '';
        return;
      }
      if (files.some(f => f.size > MAX_UPLOAD_BYTES)) {
        addToast('One or more photos exceed the 5 MB limit.', 'error');
        e.target.value = '';
        return;
      }
      const formData = new FormData();
      files.forEach(file => formData.append('galleryImages', file));
      try {
        const { data } = await api.post(`/clubs/${clubInfo._id}/galleries/${galleryEvent.id || galleryEvent._id}/images`, formData);
        setClubInfo(data);
        const updatedGallery = data.galleries.find(g => g._id === (galleryEvent.id || galleryEvent._id));
        setGalleryEvent(updatedGallery);
        fetchClub();
        addToast('Photos uploaded successfully', 'success');
      } catch (err) {
        addToast(err.response?.data?.error?.message || 'Failed to upload photos', 'error');
      } finally {
        e.target.value = '';
      }
    };

    const handleDeletePhoto = async (photoUrl) => {
      if (!window.confirm('Are you sure you want to permanently delete this photo?')) return;
      try {
        const { data } = await api.delete(`/clubs/${clubInfo._id}/galleries/${galleryEvent.id || galleryEvent._id}/images`, { data: { imageUrl: photoUrl } });
        setClubInfo(data);
        const updatedGallery = data.galleries.find(g => g._id === (galleryEvent.id || galleryEvent._id));
        setGalleryEvent(updatedGallery);
        fetchClub();

        if (updatedGallery.images.length === 0) {
          setExpandedPhotoIndex(null);
        } else if (expandedPhotoIndex >= updatedGallery.images.length) {
          setExpandedPhotoIndex(updatedGallery.images.length - 1);
        }
        addToast('Photo deleted successfully', 'success');
      } catch (err) {
        addToast('Failed to delete photo', 'error');
      }
    };

    const handleCreatePastEvent = async (e) => {
      e.preventDefault();
      if (isCreatingGallery) return;
      if (eventPhotos.length > MAX_GALLERY_FILES) {
        addToast(`You can upload at most ${MAX_GALLERY_FILES} gallery photos at once.`, 'error');
        return;
      }
      if (eventPhotos.some(f => f.size > MAX_UPLOAD_BYTES)) {
        addToast('One or more gallery photos exceed the 5 MB size limit.', 'error');
        return;
      }
      const formData = new FormData(e.target);

      formData.delete('galleryImages');
      eventPhotos.forEach(file => {
        formData.append('galleryImages', file);
      });

      setIsCreatingGallery(true);
      try {
        await api.post(`/clubs/${clubInfo._id}/galleries`, formData);

        addToast('Gallery created successfully!', 'success');
        setIsPastEventModalOpen(false);
        setEventPhotos([]);
        setEventThumbnailPreview(null);
        fetchClub(); // Refresh list
      } catch (err) {
        addToast(err.response?.data?.error?.message || 'Failed to create gallery', 'error');
      } finally {
        setIsCreatingGallery(false);
      }
    };

    const handleRemoveGallery = async (evtId) => {
      if (!window.confirm('Are you sure you want to permanently delete this past event showcase?')) return;
      try {
        await api.delete(`/clubs/${clubInfo._id}/galleries/${evtId}`);
        addToast('Past event deleted successfully!', 'success');
        fetchClub(); // Refresh list
      } catch (err) {
        addToast('Failed to delete past event', 'error');
      }
    };

    const getMembersByLevel = () => {
      const levels = {};
      (clubInfo?.teamMembers || []).forEach(m => {
        const lvl = m.level || 1;
        if (!levels[lvl]) levels[lvl] = [];
        levels[lvl].push(m);
      });
      return Object.keys(levels).sort((a, b) => parseInt(a) - parseInt(b)).map(k => levels[k]);
    };
    if (loading) {
      return (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px' }}>
          <LatticeLoader status="working" label="Loading club profile" pattern="orbit" grid={3} shape="round" cellSize={6} gap={2} fontSize={14} step={90} idleOpacity={0.15} showTimer color="var(--text)" />
        </div>
      );
    }

    if (loadError && !clubInfo) {
      return (
        <div className="host-workspace">
          <div className="workspace-panel workspace-empty" role="alert">
            <AlertCircle size={32} />
            <h3>Unable to load club profile.</h3>
            <button type="button" className="host-modal__btn host-modal__btn--primary" onClick={() => { setLoading(true); fetchClub(); }}>
              Retry
            </button>
          </div>
        </div>
      );
    }

    // CREATE CLUB VIEW
    if (!clubInfo) {
      return (
        <div className="host-workspace club-onboarding">
          <HostPageHeader
            title={<>Register Your <em>Club</em></>}
            subtitle="Before you can publish events and vacancies, you must register your club details."
          />
          <section className="workspace-panel">
            <form onSubmit={handleCreateClub}>
              <div className="host-modal__field club-onboarding__logo" style={{ marginBottom: 0 }}>
                <label className="host-modal__label" htmlFor="club-onboarding-logo">Club Logo (Optional)</label>
                <div className="club-onboarding__logo-row">
                  <div className="organizer-emblem" aria-hidden="true">
                    {createLogoPreview ? <img src={createLogoPreview} alt="" /> : <ImageIcon size={26} />}
                  </div>
                  <div className="club-onboarding__logo-actions">
                    <input
                      id="club-onboarding-logo"
                      name="logo"
                      type="file"
                      accept="image/*"
                      className="host-modal__input"
                      onChange={handleOnboardingLogoChange}
                    />
                    {createLogoPreview && (
                      <button
                        type="button"
                        className="host-modal__btn host-modal__btn--secondary"
                        onClick={() => {
                          if (createLogoPreview) URL.revokeObjectURL(createLogoPreview);
                          setCreateLogoFile(null);
                          setCreateLogoPreview('');
                        }}
                      >
                        Remove Logo
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="host-modal__field" style={{ marginBottom: 0 }}>
                <label className="host-modal__label">Club Name</label>
                <input name="name" type="text" className="host-modal__input" placeholder="e.g. University Chess Club" required />
              </div>
              <div className="host-modal__field" style={{ marginBottom: 0 }}>
                <label className="host-modal__label">Description</label>
                <textarea name="description" className="host-modal__textarea" placeholder="Describe the club's mission and purpose..." rows={4} required />
              </div>
              <div className="host-modal__field" style={{ marginBottom: 0 }}>
                <label className="host-modal__label">Category</label>
                <input name="categories" type="text" className="host-modal__input" placeholder="e.g. Sports, Technical, Arts" required />
              </div>
              <div className="host-modal__field" style={{ marginBottom: 0 }}>
                <label className="host-modal__label">Contact Number (Optional)</label>
                <input name="contactNumber" type="tel" className="host-modal__input" placeholder="e.g. +1 555-0123" />
              </div>
              <div className="host-modal__field" style={{ marginBottom: 0 }}>
                <label className="host-modal__label">Instagram Handle (Optional)</label>
                <input name="instagram" type="text" className="host-modal__input" placeholder="e.g. @chessclub" />
              </div>
                <button type="submit" disabled={isCreatingClub} className="host-modal__btn host-modal__btn--primary" style={{ marginTop: '16px' }}>
                  {isCreatingClub ? 'Registering...' : 'Register Club'}
                </button>
            </form>
          </section>
        </div>
      );
    }

    // CLUB PROFILE VIEW
    return (
      <div className="host-workspace host-club-profile">
        <HostPageHeader
          title={<>Club <em>Profile</em></>}
          subtitle="Manage your public profile, team hierarchy and event galleries."
          action={
            <button type="button" className="host-modal__btn host-modal__btn--primary" onClick={() => setIsEditClubOpen(true)}>
              <Pencil size={15} /> Edit Club Profile
            </button>
          }
        />
        <div className="organizer-profile">
          <aside className="workspace-panel organizer-bio">
            <div className="organizer-emblem-wrap">
              <div className="organizer-emblem">
                {clubInfo.logo && logoFailed !== clubInfo.logo ? (
                  <img
                    src={assetUrl(clubInfo.logo)}
                    alt={`${clubInfo.name} logo`}
                    onError={() => setLogoFailed(clubInfo.logo)}
                  />
                ) : clubInfo.name.slice(0, 2).toUpperCase()}
              </div>
              <button
                type="button"
                className="organizer-emblem__upload"
                onClick={() => profileLogoInputRef.current?.click()}
                disabled={logoUploading}
                aria-label="Upload or change club logo"
                title="Upload or change club logo"
              >
                <Camera size={14} />
              </button>
              <input
                ref={profileLogoInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleProfileLogoChange}
              />
            </div>
            <h2 className="workspace-title">{clubInfo.name}</h2>
            <div className="workspace-inline">
              {clubInfo.categories?.map(category => <span className="workspace-pill" key={category}>{category}</span>)}
            </div>
            <p className="host-club-profile__about-text">{clubInfo.description}</p>
            <h3>Contact <em>details</em></h3>
            <div className="organizer-contacts">
              <a href={`mailto:${clubInfo.hostId?.settings?.presidentEmail || clubInfo.hostId?.email || 'contact@' + clubInfo.name.replace(/\s+/g, '').toLowerCase() + '.edu'}`} className="host-club-profile__contact-tile" target="_blank" rel="noopener noreferrer">
                <Mail size={18} strokeWidth={1.8} />
                <span>Email</span>
              </a>
              {(clubInfo.hostId?.contactNumber || clubInfo.contactNumber) && (
                <a href={`tel:${clubInfo.hostId?.contactNumber || clubInfo.contactNumber}`} className="host-club-profile__contact-tile">
                  <Phone size={18} strokeWidth={1.8} />
                  <span>Phone</span>
                </a>
              )}
              {(clubInfo.hostId?.settings?.instagramUrl || clubInfo.instagram) && (
                <a href={clubInfo.hostId?.settings?.instagramUrl?.startsWith('http') ? clubInfo.hostId?.settings?.instagramUrl : `https://instagram.com/${(clubInfo.hostId?.settings?.instagramUrl || clubInfo.instagram)?.replace('@', '')}`} className="host-club-profile__contact-tile" target="_blank" rel="noopener noreferrer">
                  <svg className="host-club-profile__contact-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                  </svg>
                  <span>Instagram</span>
                </a>
              )}
            </div>
          </aside>
          <section className="workspace-panel">
            <div className="workspace-heading">
              <h2>Team <em>hierarchy</em></h2>
              <button className="host-modal__btn host-modal__btn--primary" onClick={() => setIsModalOpen(true)}>
                <Plus size={16} />Add Team Member
              </button>
            </div>
            <div className="organizer-roster">
              <div className="organizer-level">
                <TeamMember member={{
                  ...clubInfo.hostId, name: clubInfo.hostId?.name || 'You', role: 'President',
                  photoUrl: clubInfo.hostId?.profilePic, email: clubInfo.hostId?.settings?.presidentEmail || clubInfo.hostId?.email,
                  isHost: true
                }} onView={setMemberDetails} />
              </div>
              {getMembersByLevel().map((members, level) => (
                <div key={level} className="organizer-level">
                  {members.map(member => (
                    <TeamMember member={member} key={member._id} onView={setMemberDetails} onRemove={handleRemoveMember} />
                  ))}
                </div>
              ))}
            </div>
          </section>
        </div>
        <section className="organizer-showcase">
          <div className="workspace-heading">
            <h2>Past events <em>showcase</em></h2>
            <button className="host-modal__btn host-modal__btn--primary" onClick={() => setIsPastEventModalOpen(true)}>
              <Plus size={16} /> Add Past Event
            </button>
          </div>
          {pastEvents.length ? (
            <div className="workspace-grid">
              {pastEvents.map(evt => (
                <article key={evt.id} className="organizer-album workspace-panel">
                  <button className="organizer-album-open" onClick={() => openGallery(evt)}>
                    <span className="organizer-cover">
                      {evt.thumbnailUrl || evt.images.length ? (
                        <img src={assetUrl(evt.thumbnailUrl || evt.images[0])} alt="" />
                      ) : <ImageIcon size={26} />}
                    </span>
                    <span className="organizer-caption">
                      <strong>{evt.title}</strong>
                      <span className="workspace-pill">{evt.images.length ? `${evt.images.length} ${evt.images.length === 1 ? 'photo' : 'photos'}` : 'No photos'}</span>
                    </span>
                  </button>
                  <button className="workspace-icon" aria-label="Remove Event" title="Remove Event"
                    onClick={() => handleRemoveGallery(evt._id || evt.id)}><Trash2 size={16} /></button>
                </article>
              ))}
            </div>
          ) : (
            <div className="workspace-panel workspace-empty">
              <Camera size={32} strokeWidth={1.35} />
              <h3>No past events to showcase yet.</h3>
              <p>Use Add Past Event to create your first gallery.</p>
            </div>
          )}
        </section>

        {/* Add Member Modal */}
        <HostModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Add Team Member"
          footer={
            <>
              <button type="button" className="host-modal__btn host-modal__btn--secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button type="button" disabled={isAddingMember} className="host-modal__btn host-modal__btn--primary" onClick={() => document.getElementById('add-member-form').requestSubmit()}>
                {isAddingMember ? 'Adding...' : 'Add Member'}
              </button>
            </>
          }
        >
          <form id="add-member-form" onSubmit={handleAddMember}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
              <div className="host-modal__field" style={{ marginBottom: '0' }}>
                <label className="host-modal__label">Full Name</label>
                <input type="text" name="name" className="host-modal__input" placeholder="e.g. Jessica Wang" required />
              </div>
              <div className="host-modal__field" style={{ marginBottom: '0' }}>
                <label className="host-modal__label">Designation / Role</label>
                <input type="text" name="role" className="host-modal__input" placeholder="e.g. Technical Lead" required />
              </div>
              <div className="host-modal__field" style={{ marginBottom: '0' }}>
                <label className="host-modal__label">Registration No.</label>
                <input type="text" name="registrationNumber" className="host-modal__input" placeholder="e.g. 21BCE0001" required />
              </div>
              <div className="host-modal__field" style={{ marginBottom: '0' }}>
                <label className="host-modal__label">Email Address</label>
                <input type="email" name="email" className="host-modal__input" placeholder="e.g. member@clubora.com" required />
              </div>
              <div className="host-modal__field" style={{ marginBottom: '0' }}>
                <label className="host-modal__label">Contact No.</label>
                <input type="text" name="contactNumber" className="host-modal__input" placeholder="e.g. 9876543210" required />
              </div>
              <div className="host-modal__field" style={{ marginBottom: '0' }}>
                <label className="host-modal__label">Hierarchy Level</label>
                <input type="number" name="level" className="host-modal__input" placeholder="e.g. 1" min="1" required />
              </div>
            </div>
            <div className="host-modal__field" style={{ marginTop: 'var(--space-md)' }}>
              <label className="host-modal__label">Photo Upload (JPEG/JPG only, Optional)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                {photoPreview && (
                  <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-full)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                    <img src={photoPreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                )}
                <div style={{ flex: 1 }}>
                  <input
                    type="file"
                    name="teamMemberPhoto"
                    className="host-modal__input"
                    accept="image/jpeg, image/jpg"
                    onChange={handlePhotoChange}
                    style={{ padding: '8px' }}
                  />
                  {photoError && (
                    <div className="rc-status-banner" style={{ marginTop: '6px', padding: '8px 10px', fontSize: '12px' }}>
                      <AlertCircle size={14} style={{ flexShrink: 0 }} />
                      <span><strong>Error:</strong> {photoError}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </form>
        </HostModal>

        {/* Gallery Modal */}
        <HostModal
          isOpen={!!galleryEvent}
          onClose={() => { setGalleryEvent(null); setExpandedPhotoIndex(null); }}
          title={galleryEvent?.title}
        >
          {galleryEvent && (
            <div className="organizer-gallery">
              {expandedPhotoIndex !== null ? (
                <div className="organizer-slide">
                  <img src={assetUrl(galleryEvent.images[expandedPhotoIndex])} alt={`Event photo ${expandedPhotoIndex + 1}`} />
                  <div className="workspace-inline">
                    <button className="workspace-icon" aria-label="Previous photo"
                      onClick={() => setExpandedPhotoIndex(prev => prev > 0 ? prev - 1 : galleryEvent.images.length - 1)}>
                      <ChevronLeft size={18} />
                    </button>
                    <span>{expandedPhotoIndex + 1} / {galleryEvent.images.length}</span>
                    <button className="workspace-icon" aria-label="Next photo"
                      onClick={() => setExpandedPhotoIndex(prev => prev < galleryEvent.images.length - 1 ? prev + 1 : 0)}>
                      <ChevronRight size={18} />
                    </button>
                    <button className="host-modal__btn host-modal__btn--secondary" onClick={() => setExpandedPhotoIndex(null)}>
                      All photos
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <label className="host-modal__btn host-modal__btn--primary">
                    <Plus size={14} /> Upload More Photos
                    <input type="file" multiple accept="image/*" className="workspace-file" onChange={handleUploadMore} />
                  </label>
                  {(galleryEvent.images?.length > 0) ? (
                    <div className="organizer-photo-grid">
                      {galleryEvent.images.map((img, idx) => img && (
                        <div key={idx}>
                          <button type="button" className="organizer-photo" onClick={() => setExpandedPhotoIndex(idx)}>
                            <img src={assetUrl(img)} alt={`Event photo ${idx + 1}`} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDeletePhoto(img); }}
                            className="workspace-icon"
                            aria-label="Remove Photo"
                            title="Remove Photo"
                          >
                            <X size={14} strokeWidth={2.5} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="workspace-empty">
                      No photos uploaded yet.
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </HostModal>

        {/* Create Past Event Modal */}
        <HostModal
          isOpen={isPastEventModalOpen}
          onClose={() => {
            setIsPastEventModalOpen(false);
            setEventPhotos([]);
            setEventThumbnailPreview(null);
          }}
          title="Add Past Event"
          footer={
            <>
              <button type="button" className="host-modal__btn host-modal__btn--secondary" onClick={() => {
                setIsPastEventModalOpen(false);
                setEventPhotos([]);
                setEventThumbnailPreview(null);
              }}>Cancel</button>
              <button type="button" disabled={isCreatingGallery} className="host-modal__btn host-modal__btn--primary" onClick={() => document.getElementById('past-event-form').requestSubmit()}>
                {isCreatingGallery ? 'Creating...' : 'Create Folder'}
              </button>
            </>
          }
        >
          <form id="past-event-form" onSubmit={handleCreatePastEvent} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div className="host-modal__field" style={{ marginBottom: 0 }}>
              <label className="host-modal__label">Event Title</label>
              <input type="text" name="title" className="host-modal__input" placeholder="e.g. Summer Festival 2023" required />
            </div>
            <div className="host-modal__field" style={{ marginBottom: 0 }}>
              <label className="host-modal__label">Date (Must be in the past)</label>
              <input type="date" name="date" className="host-modal__input" max={new Date().toISOString().split('T')[0]} required />
            </div>
            <div className="host-modal__field" style={{ marginBottom: 0 }}>
              <label className="host-modal__label">Description</label>
              <textarea name="description" className="host-modal__textarea" placeholder="Describe the event..." rows={3} required />
            </div>
            <div className="host-modal__field" style={{ marginBottom: 0 }}>
              <label className="host-modal__label">Event Thumbnail</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                {eventThumbnailPreview && (
                  <div style={{ width: '48px', height: '48px', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                    <img src={eventThumbnailPreview} alt="Thumbnail Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                )}
                <div style={{ flex: 1 }}>
                  <input type="file" name="thumbnailImage" className="host-modal__input" accept="image/jpeg, image/jpg, image/png" required style={{ padding: '8px' }} onChange={handleEventThumbnailChange} />
                </div>
              </div>
            </div>
            <div className="host-modal__field" style={{ marginBottom: 0 }}>
              <label className="host-modal__label">Event Photos</label>
              <input type="file" name="galleryImages" className="host-modal__input" multiple accept="image/jpeg, image/jpg, image/png" style={{ padding: '8px' }} onChange={handleEventPhotosChange} required={eventPhotos.length === 0} />
              {eventPhotos.length > 0 && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                  {eventPhotos.map((file, idx) => (
                    <div key={idx} style={{ position: 'relative', width: '48px', height: '48px', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                        {eventPhotoPreviews[idx] && <img src={eventPhotoPreviews[idx]} alt="Event Photo Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                        <button type="button" aria-label="Remove selected photo" onClick={() => removeEventPhoto(idx)} style={{ position: 'absolute', top: 0, right: 0, background: 'var(--overlay)', border: 'none', color: 'var(--heading)', borderRadius: '0 0 0 4px', cursor: 'pointer', padding: '2px' }}>
                          <X size={10} />
                        </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <input type="hidden" name="location" value="Past Event" />
          </form>
        </HostModal>

        {/* Edit Club Profile Modal */}
        <HostModal
          isOpen={isEditClubOpen}
          onClose={() => setIsEditClubOpen(false)}
          title="Edit Club Profile"
          footer={
            <>
              <button type="button" className="host-modal__btn host-modal__btn--secondary" onClick={() => setIsEditClubOpen(false)}>Cancel</button>
              <button type="button" disabled={isSavingClub} className="host-modal__btn host-modal__btn--primary" onClick={() => document.getElementById('edit-club-form').requestSubmit()}>
                {isSavingClub ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          }
        >
          <form id="edit-club-form" onSubmit={handleUpdateClub} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div className="host-modal__field" style={{ marginBottom: 0 }}>
              <label htmlFor="edit-club-name" className="host-modal__label">Club Name</label>
              <input id="edit-club-name" name="name" type="text" className="host-modal__input" defaultValue={clubInfo.name} required />
            </div>
            <div className="host-modal__field" style={{ marginBottom: 0 }}>
              <label htmlFor="edit-club-desc" className="host-modal__label">Description</label>
              <textarea id="edit-club-desc" name="description" className="host-modal__textarea" rows={4} defaultValue={clubInfo.description || ''} required />
            </div>
            <div className="host-modal__field" style={{ marginBottom: 0 }}>
              <label htmlFor="edit-club-cats" className="host-modal__label">Categories (comma separated)</label>
              <input id="edit-club-cats" name="categories" type="text" className="host-modal__input" defaultValue={(clubInfo.categories || []).join(', ')} required />
            </div>
            <div className="workspace-pair">
              <div className="host-modal__field" style={{ flex: 1, marginBottom: 0 }}>
                <label htmlFor="edit-club-phone" className="host-modal__label">Contact Number</label>
                <input id="edit-club-phone" name="contactNumber" type="tel" className="host-modal__input" defaultValue={clubInfo.contactNumber || ''} />
              </div>
              <div className="host-modal__field" style={{ flex: 1, marginBottom: 0 }}>
                <label htmlFor="edit-club-year" className="host-modal__label">Established Year</label>
                <input id="edit-club-year" name="establishedYear" type="number" min="1800" max="2100" className="host-modal__input" defaultValue={clubInfo.establishedYear || ''} />
              </div>
            </div>
            <div className="host-modal__field" style={{ marginBottom: 0 }}>
              <label htmlFor="edit-club-ig" className="host-modal__label">Instagram Handle</label>
              <input id="edit-club-ig" name="instagram" type="text" className="host-modal__input" defaultValue={clubInfo.instagram || ''} />
            </div>
          </form>
        </HostModal>

        {/* Member Details Modal */}
        {memberDetails && (
          <div className="organizer-member-modal">
            <HostModal
              isOpen
              onClose={() => setMemberDetails(null)}
              title="Member Details"
            >
              <div className="organizer-person-summary">
                <MemberPortrait member={memberDetails} />
                <div>
                  <span className="workspace-label">{clubInfo.name}</span>
                  <h3 className="workspace-title">{memberDetails.name}</h3>
                  <span className="workspace-pill">{memberDetails.role}</span>
                </div>
              </div>
              <dl className="organizer-person-details">
                <div>
                  <dt><Mail size={16} />Email</dt>
                  <dd>
                    {memberDetails.email ? (
                      <a href={`mailto:${memberDetails.email}`}>{memberDetails.email}</a>
                    ) : 'No email provided'}
                  </dd>
                </div>
                <div>
                  <dt><Phone size={16} />Phone</dt>
                  <dd>
                    {memberDetails.contactNumber ? (
                      <a href={`tel:${memberDetails.contactNumber}`}>{memberDetails.contactNumber}</a>
                    ) : 'No contact number provided'}
                  </dd>
                </div>
              </dl>
            </HostModal>
          </div>
        )
        }
      </div >
    );
  }

  function MemberPortrait({ member }) {
    return (
      <span className="organizer-portrait" aria-hidden="true">
        {member.photoUrl ? <img src={assetUrl(member.photoUrl)} alt="" />
          : (member.initials || member.name.split(' ').map(n => n[0]).join('')).slice(0, 2)}
      </span>
    );
  }

  function TeamMember({ member, onView, onRemove }) {
    return (
      <div className="organizer-member">
        <button type="button" onClick={() => onView(member)}>
          <MemberPortrait member={member} />
          <span>{member.name}<small>{member.role}</small></span>
        </button>
        {onRemove && (
          <button className="workspace-icon" title="Remove Member" aria-label={`Remove ${member.name}`}
            onClick={e => onRemove(member._id, e)}><X size={14} /></button>
        )}
      </div>
    );
  }

  export default HostClubProfile;
