import { useState, useEffect } from 'react';
import { Plus, Briefcase, Users, CalendarCheck, UserCheck, Inbox, Trash2 } from 'lucide-react';
import HostPageHeader from '../components/HostPageHeader';
import HostStatCard from '../components/HostStatCard';
import HostModal from '../components/HostModal';
import FormBuilder from '../components/FormBuilder';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

function HostRecruitment() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [vacancies, setVacancies] = useState([]);
  const [club, setClub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [applicantsCount, setApplicantsCount] = useState(0);
  const [interviewsCount, setInterviewsCount] = useState(0);
  const [hiredCount, setHiredCount] = useState(0);
  
  const [attachForm, setAttachForm] = useState(false);
  const [formFields, setFormFields] = useState([]);
  
  const { addToast } = useToast();

  useEffect(() => {
    fetchClubAndVacancies();
    
    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchClubAndVacancies({ silent: true });
    }, 5000);
    
    return () => clearInterval(intervalId);
  }, []);

  const fetchClubAndVacancies = async ({ silent = false } = {}) => {
    if (!silent) setLoadError(false);
    try {
      const clubRes = await api.get('/clubs/my-club');
      setClub(clubRes.data);
      if (clubRes.data) {
        const [vacRes, appsRes] = await Promise.all([
          api.get(`/recruitments/club/${clubRes.data._id}`),
          api.get('/applications/club'),
        ]);
        setVacancies(vacRes.data);

        const apps = appsRes.data;
        setApplicantsCount(apps.length);
        
        const interviews = apps.filter(a => a.interview != null || a.status === 'Interview Scheduled' || a.status === 'Interviewed');
        setInterviewsCount(interviews.length);
        
        const hired = apps.filter(a => (a.status === 'Hired' || a.status === 'Accepted') && new Date(a.updatedAt).getMonth() === new Date().getMonth());
        setHiredCount(hired.length);
      }
    } catch (err) {
      if (err.response?.status === 404) {
        setClub(null);
      } else if (!silent) {
        setLoadError(true);
        addToast('Error fetching data', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (isPublishing) return;
    if (!club) {
      addToast('Please create a club profile first', 'error');
      return;
    }

    if (attachForm && formFields.length === 0) {
      addToast('Please add at least one field to the application form, or disable it.', 'error');
      return;
    }

    const formData = new FormData(e.target);
    const payload = Object.fromEntries(formData);
    payload.clubId = club._id;
    if (payload.type !== undefined) {
      payload.type = payload.type.trim();
      if (!payload.type) delete payload.type;
    }
    
    // Convert deadline to ISO Date
    if (payload.deadline) {
      payload.deadline = new Date(`${payload.deadline}T23:59:59.999`).toISOString();
    }

    setIsPublishing(true);
    try {
      let createdFormId = null;
      if (attachForm && formFields.length > 0) {
        const formPayload = {
          title: `${payload.title} - Application Form`,
          description: `Application form for ${payload.title}`,
          fields: formFields
        };
        const formRes = await api.post('/forms', formPayload);
        createdFormId = formRes.data._id;
      }

      if (createdFormId) {
        payload.formId = createdFormId;
      }

      await api.post('/recruitments', payload);
      addToast('Vacancy published successfully!', 'success');
      setIsModalOpen(false);
      fetchClubAndVacancies();
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to publish vacancy', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDeleteVacancy = async (id) => {
    if (!window.confirm('Are you sure you want to delete this vacancy?')) return;
    try {
      await api.delete(`/recruitments/${id}`);
      addToast('Vacancy deleted successfully!', 'success');
      fetchClubAndVacancies();
    } catch (err) {
      addToast('Failed to delete vacancy', 'error');
    }
  };

  return (
    <div className="host-workspace host-recruitment">
      <HostPageHeader
        title={<>Club <em>Recruitment</em></>}
        subtitle="Publish roles and track applications, interviews and hiring."
        action={
          <button className="host-recruitment__publish-btn" onClick={() => {
            setAttachForm(false);
            setFormFields([]);
            setIsModalOpen(true);
          }}>
            <Plus size={18} strokeWidth={2} />
            <span>Publish Vacancy</span>
          </button>
        }
      />

      <div className="host-recruitment__stats">
        <HostStatCard
          icon={Briefcase}
          value={vacancies.filter(role => role.status === 'Open').length}
          label="Active Vacancies"
          colorClass="host-stat-card--info"
        />
        <HostStatCard
          icon={Users}
          value={applicantsCount}
          label="Total Applicants"
          colorClass="host-stat-card--success"
        />
        <HostStatCard
          icon={CalendarCheck}
          value={interviewsCount}
          label="Interviews Set"
          colorClass="host-stat-card--warning"
        />
        <HostStatCard
          icon={UserCheck}
          value={hiredCount}
          label="Hired This Month"
          colorClass="host-stat-card--danger"
        />
      </div>

      <section>
        <div className="workspace-heading"><h2>Recruitment <em>roles</em></h2></div>
        {loading ? (
          <div className="workspace-panel workspace-empty">Loading recruitments...</div>
        ) : loadError ? (
          <div className="workspace-panel workspace-empty" role="alert">
            <p className="host-recruitment__empty-text">Could not load recruitment roles.</p>
            <button type="button" className="host-modal__btn host-modal__btn--primary" onClick={() => { setLoading(true); fetchClubAndVacancies(); }}>
              Retry
            </button>
          </div>
        ) : vacancies.length > 0 ? (
          <div className="workspace-grid">
            {vacancies.map(vacancy => (
              <article key={vacancy._id} className="workspace-panel organizer-role">
                <div className="workspace-heading">
                  <span className="workspace-label">{vacancy.type || 'Role'}</span>
                  <button className="workspace-icon" onClick={() => handleDeleteVacancy(vacancy._id)}
                    title="Delete Vacancy" aria-label="Delete Vacancy"><Trash2 size={16} /></button>
                </div>
                <h3 className="workspace-title">{vacancy.title}</h3>
                <p>{vacancy.description}</p>
                <footer>
                  <span className="workspace-inline">
                    <CalendarCheck size={16} />
                    {vacancy.deadline ? `Ends ${new Date(vacancy.deadline).toLocaleDateString()}` : 'No deadline listed'}
                  </span>
                  {vacancy.status && <span className="workspace-pill">{vacancy.status}</span>}
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div className="workspace-panel workspace-empty">
            <Inbox size={48} strokeWidth={1.2} />
            <p className="host-recruitment__empty-text">No active recruitment roles published.</p>
            <p className="host-recruitment__empty-hint">Click "Publish Vacancy" to create your first role listing.</p>
          </div>
        )}
      </section>

      <HostModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Publish Vacancy"
        footer={
          <>
            <button type="button" className="host-modal__btn host-modal__btn--secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button type="button" disabled={isPublishing} className="host-modal__btn host-modal__btn--primary" onClick={() => document.getElementById('recruitment-form').requestSubmit()}>
              {isPublishing ? 'Publishing...' : 'Publish Role'}
            </button>
          </>
        }
      >
        <form id="recruitment-form" onSubmit={handlePublish}>
          <div className="host-modal__field">
            <label className="host-modal__label">Role Title</label>
            <input name="title" type="text" className="host-modal__input" placeholder="e.g. Technical Lead" required />
          </div>
          <div className="host-modal__field">
            <label className="host-modal__label">Department / Type</label>
            <input name="type" type="text" className="host-modal__input" placeholder="e.g. Core Team" />
          </div>
          <div className="host-modal__field">
            <label className="host-modal__label">Application Deadline</label>
            <input name="deadline" type="date" className="host-modal__input" required />
          </div>
          <div className="host-modal__field">
            <label className="host-modal__label">Role Description</label>
            <textarea name="description" className="host-modal__textarea" placeholder="Describe the responsibilities..." required />
          </div>

          <div className="host-modal__field" style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <label className="host-modal__label" style={{ marginBottom: 0 }}>Attach Application Form</label>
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

export default HostRecruitment;
