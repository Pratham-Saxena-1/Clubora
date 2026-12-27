import { useState, useRef, useEffect } from 'react';
import { Plus, ArrowRight, CalendarDays } from 'lucide-react';
import HostPageHeader from '../components/HostPageHeader';
import HostEventCard from '../components/HostEventCard';
import CampusScene from '../components/CampusScene';
import HostModal from '../components/HostModal';
import FormBuilder from '../components/FormBuilder';
import LatticeLoader from '../components/LatticeLoader';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

function HostDashboard() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [events, setEvents] = useState([]);
  const [club, setClub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isSavingEvent, setIsSavingEvent] = useState(false);
  const [attachForm, setAttachForm] = useState(false);
  const [formFields, setFormFields] = useState([]);
  
  // File inputs state
  const [bannerFileName, setBannerFileName] = useState('No file chosen');
  const bannerInputRef = useRef(null);
  
  const { addToast } = useToast();

  useEffect(() => {
    fetchClubAndEvents();
  }, []);

  const fetchClubAndEvents = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const clubRes = await api.get('/clubs/my-club');
      setClub(clubRes.data);
      if (clubRes.data) {
        const eventsRes = await api.get(`/events?clubId=${clubRes.data._id}`);
        setEvents(eventsRes.data);
      }
    } catch (err) {
      if (err.response?.status === 404) {
        setClub(null);
        setEvents([]);
      } else {
        setLoadError(true);
        addToast('Error fetching data', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (isSavingEvent) return;
    if (!club) {
      addToast('Please create a club profile first', 'error');
      return;
    }

    const formData = new FormData(e.target);
    formData.append('clubId', club._id);
    
    const isPaid = formData.get('isPaid') === 'true';
    if (!isPaid) {
      formData.set('fee', 0);
    }
    
    let dateTime = new Date().toISOString();
    try {
      const dateVal = formData.get('date');
      const timeVal = formData.get('time');
      if (dateVal && timeVal) {
        dateTime = new Date(`${dateVal}T${timeVal}`).toISOString();
      }
    } catch (e) {
      console.warn("Date parsing failed", e);
    }
    formData.set('dateTime', dateTime);
    
    setIsSavingEvent(true);
    try {
      let createdFormId = null;
      if (attachForm && formFields.length > 0) {
        // Create or update form first
        const formPayload = {
          title: `${formData.get('title')} - Registration Form`,
          description: `Registration form for ${formData.get('title')}`,
          fields: formFields
        };
        if (editingEvent?.formId) {
          await api.put(`/forms/${editingEvent.formId._id || editingEvent.formId}`, formPayload);
          createdFormId = editingEvent.formId._id || editingEvent.formId;
        } else {
          const formRes = await api.post('/forms', formPayload);
          createdFormId = formRes.data._id;
        }
      }

      if (createdFormId) {
        formData.set('formId', createdFormId);
      } else if (editingEvent) {
        formData.set('formId', '');
      }
      
      if (editingEvent) {
        await api.put(`/events/${editingEvent._id}`, formData);
        addToast('Event updated successfully!', 'success');
      } else {
        await api.post('/events', formData);
        addToast('Event created successfully!', 'success');
      }
      setIsModalOpen(false);
      fetchClubAndEvents();
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to save event', 'error');
    } finally {
      setIsSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (event) => {
    try {
      await api.delete(`/events/${event._id}`);
      addToast('Event deleted successfully', 'success');
      fetchClubAndEvents();
    } catch (err) {
      addToast('Failed to delete event', 'error');
    }
  };

  const handleViewAll = () => {
    document.getElementById('club-events')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  
  const openCreateModal = () => {
    setEditingEvent(null);
    setBannerFileName('No file chosen');
    setAttachForm(false);
    setFormFields([]);
    setIsModalOpen(true);
  };
  
  const openEditModal = (event) => {
    setEditingEvent(event);
    setBannerFileName('No file chosen');
    if (event.formId) {
      setAttachForm(true);
      setFormFields(event.formId.fields || []);
    } else {
      setAttachForm(false);
      setFormFields([]);
    }
    setIsModalOpen(true);
  };

  return (
    <div className="host-workspace host-dashboard">
      <HostPageHeader
        artwork={<CampusScene />}
        eyebrow={club?.name}
        title={<>Organizer <em>Overview</em></>}
        subtitle="Create and edit events, then review the students who registered."
        action={
          <button className="host-dashboard__create-btn" onClick={openCreateModal}>
            <Plus size={18} /> Create Event
          </button>
        }
      />

      <section id="club-events" className="host-dashboard__section">
        <div className="workspace-heading">
          <h2>Club <em>Events</em></h2>
          {events.length > 0 && (
            <button type="button" className="host-dashboard__view-all-btn" onClick={handleViewAll}>
              View All Events <ArrowRight size={16} />
            </button>
          )}
        </div>
        {loading ? (
          <div className="workspace-panel workspace-empty">
            <LatticeLoader status="working" label="Loading events" pattern="orbit" grid={3} shape="round" cellSize={6} gap={2} fontSize={14} step={90} idleOpacity={0.15} showTimer color="var(--text)" />
          </div>
        ) : loadError ? (
          <div className="workspace-panel workspace-empty" role="alert">
            <h3>Couldn’t load dashboard data.</h3>
            <button type="button" className="host-modal__btn host-modal__btn--primary" onClick={fetchClubAndEvents}>
              Retry
            </button>
          </div>
        ) : events.length ? (
          <div className="workspace-grid">
            {events.map(event => (
              <HostEventCard key={event._id || event.id} event={event} onEdit={openEditModal} onDelete={handleDeleteEvent} />
            ))}
          </div>
        ) : (
          <div className="workspace-panel workspace-empty">
            <CalendarDays size={32} strokeWidth={1.35} />
            <h3>No events created yet.</h3>
          </div>
        )}
      </section>

      <HostModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEvent ? 'Edit Event Details' : 'Create New Event'}
        footer={
          <>
            <button type="button" className="host-modal__btn host-modal__btn--secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button type="button" disabled={isSavingEvent} className="host-modal__btn host-modal__btn--primary" onClick={() => document.getElementById('event-form').requestSubmit()}>
              {isSavingEvent ? 'Saving...' : (editingEvent ? 'Save Changes' : 'Create Event')}
            </button>
          </>
        }
      >
        <form id="event-form" onSubmit={handleCreateSubmit}>
          <div className="host-modal__field">
            <label className="host-modal__label">Event Title</label>
            <input 
              name="title"
              type="text" 
              className="host-modal__input" 
              placeholder="e.g. Winter Gala 2024" 
              defaultValue={editingEvent?.title || ''}
              required 
            />
          </div>
          <div className="workspace-pair">
            <div className="host-modal__field" style={{ flex: 1 }}>
              <label className="host-modal__label">Date</label>
              <input 
                name="date"
                type="date" 
                className="host-modal__input" 
                defaultValue={editingEvent?.dateTime ? new Date(new Date(editingEvent.dateTime).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0] : ''}
                required 
              />
            </div>
            <div className="host-modal__field" style={{ flex: 1 }}>
              <label className="host-modal__label">Time</label>
              <input 
                name="time"
                type="time" 
                className="host-modal__input" 
                defaultValue={editingEvent?.dateTime ? new Date(new Date(editingEvent.dateTime).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[1].slice(0, 5) : ''}
                required 
              />
            </div>
          </div>
          <div className="host-modal__field">
            <label className="host-modal__label">Venue</label>
            <input 
              name="location"
              type="text" 
              className="host-modal__input" 
              placeholder="e.g. Main Auditorium"
              defaultValue={editingEvent?.location || ''}
              required 
            />
          </div>
          <div className="host-modal__field">
            <label htmlFor="event-capacity" className="host-modal__label">Capacity (optional)</label>
            <input id="event-capacity" name="capacity" type="number" min="1" step="1"
              className="host-modal__input" placeholder="Unlimited" defaultValue={editingEvent?.capacity || ''} />
          </div>
          <div className="host-modal__field">
            <label className="host-modal__label">Description</label>
            <textarea 
              name="description"
              className="host-modal__textarea" 
              placeholder="Summarize the activities..." 
              defaultValue={editingEvent?.description || ''}
              required 
            />
          </div>
          
          <div className="host-modal__field">
            <label className="host-modal__label">Event Type</label>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input 
                  type="radio" 
                  name="isPaid" 
                  value="false" 
                  defaultChecked={!editingEvent?.isPaid}
                  onChange={(e) => {
                    const feeInput = document.getElementById('event-fee-input');
                    if (feeInput) feeInput.style.display = 'none';
                  }}
                />
                <span style={{ fontSize: '14px' }}>Free Event</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input 
                  type="radio" 
                  name="isPaid" 
                  value="true" 
                  defaultChecked={editingEvent?.isPaid}
                  onChange={(e) => {
                    const feeInput = document.getElementById('event-fee-input');
                    if (feeInput) feeInput.style.display = 'block';
                  }}
                />
                <span style={{ fontSize: '14px' }}>Paid Event</span>
              </label>
            </div>
          </div>
          
          <div className="host-modal__field" id="event-fee-input" style={{ display: editingEvent?.isPaid ? 'block' : 'none' }}>
            <label className="host-modal__label">Event Fee Amount (₹)</label>
            <input 
              name="fee"
              type="number" 
              min="0"
              className="host-modal__input" 
              placeholder="e.g. 500"
              defaultValue={editingEvent?.fee || ''}
            />
          </div>

          <div className="host-modal__field" style={{ marginTop: '16px' }}>
            <label className="host-modal__label" style={{ textTransform: 'none', color: 'var(--text-secondary)' }}>Event Banner (JPEG/JPG only)</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
              <button 
                type="button" 
                onClick={() => bannerInputRef.current?.click()}
                style={{ padding: '8px 16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-full)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontSize: 'var(--font-sm)', fontWeight: 600 }}
              >
                Choose file
              </button>
              <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text-tertiary)' }}>{bannerFileName}</span>
              <input 
                type="file" 
                name="coverImage"
                ref={bannerInputRef}
                style={{ display: 'none' }}
                accept="image/jpeg, image/jpg"
                onChange={(e) => setBannerFileName(e.target.files[0]?.name || 'No file chosen')}
              />
            </div>
          </div>
          
          <div className="host-modal__field" style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <label className="host-modal__label" style={{ marginBottom: 0 }}>Attach Registration Form</label>
              <label className="switch" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={attachForm}
                  onChange={e => setAttachForm(e.target.checked)}
                />
                <span style={{ fontSize: '14px' }}>{attachForm ? 'Enabled' : 'Disabled'}</span>
              </label>
            </div>
            
            {attachForm && (
              <div style={{ marginTop: '16px' }}>
                <FormBuilder fields={formFields} setFields={setFormFields} />
              </div>
            )}
          </div>
        </form>
      </HostModal>
    </div>
  );
}

export default HostDashboard;
