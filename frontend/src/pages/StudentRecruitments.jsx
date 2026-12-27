import { useState, useEffect } from 'react';
import { CalendarDays, Clock, MapPin, X } from 'lucide-react';
import { ClubMark, Collection, CollectionAction } from '../components/StudentCollection';
import StudentPageHeader from '../components/StudentPageHeader';
import LatticeLoader from '../components/LatticeLoader';
import DynamicFormFiller from '../components/DynamicFormFiller';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { buildDynamicFormData, validateDynamicForm } from '../utils/formSubmission';
import { formatInterviewDate, isExternalHttpUrl } from '../utils/formatters';

function StudentRecruitments() {
  const [vacancies, setVacancies] = useState([]);
  const [applied, setApplied] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const { user } = useAuth();

  // Application Modal state
  const [selectedVacancy, setSelectedVacancy] = useState(null);
  const [answers, setAnswers] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const { addToast } = useToast();

  useEffect(() => {
    if (user?.id) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    setLoadError(false);
    try {
      const [vacRes, appRes] = await Promise.all([
        api.get('/recruitments'),
        api.get(`/applications/student/${user.id}`)
      ]);
      setVacancies(vacRes.data);

      const appliedMap = {};
      appRes.data.forEach(app => {
        const recId = app.recruitmentId?._id || app.recruitmentId;
        if (recId) appliedMap[recId] = app;
      });
      setApplied(appliedMap);
    } catch (err) {
      setLoadError(true);
      addToast('Failed to load recruitments', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const expired = role => role?.deadline && Date.parse(role.deadline) <= Date.now();
      setVacancies(current => current.filter(role => !expired(role)));
      if (expired(selectedVacancy)) setSelectedVacancy(null);
    }, 10000);
    return () => clearInterval(timer);
  }, [selectedVacancy]);

  const handleOpenApplication = (vacancy) => {
    setSelectedVacancy(vacancy);
    setAnswers({});
    setFieldErrors({});
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (submitting || applied[selectedVacancy?._id]) return;

    if (selectedVacancy.formId) {
      const check = validateDynamicForm(selectedVacancy.formId, answers);
      if (!check.valid) {
        setFieldErrors(check.errors);
        addToast(check.firstMessage, 'error');
        return;
      }
    }
    setFieldErrors({});
    setSubmitting(true);

    try {
        const apiFormData = buildDynamicFormData({
          answers,
          contextType: 'Recruitment',
          contextId: selectedVacancy._id,
          formId: selectedVacancy.formId?._id || selectedVacancy.formId,
        });

        let createdApp = null;
        if (selectedVacancy.formId) {
          const res = await api.post(`/forms/${selectedVacancy.formId._id || selectedVacancy.formId}/submit`, apiFormData);
          createdApp = res.data?.application || { status: 'Pending' };
        } else {
          apiFormData.append('recruitmentId', selectedVacancy._id);
          const res = await api.post('/applications', apiFormData);
          createdApp = res.data || { status: 'Pending' };
        }

        setApplied(prev => ({ ...prev, [selectedVacancy._id]: createdApp }));
        addToast(`Successfully applied for ${selectedVacancy.title}!`, 'success');
        setSelectedVacancy(null);
      } catch (err) {
        addToast(err.response?.data?.error?.message || 'Failed to submit application', 'error');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="student-collection">
        <StudentPageHeader
          title={<>Club <em>Recruitments</em></>}
          subtitle="Browse open roles and apply to campus clubs."
        />
        {loadError && !loading && (
          <div className="workspace-panel workspace-empty" role="alert" style={{ marginBottom: '20px' }}>
            <p>Unable to load recruitments right now.</p>
            <button type="button" className="host-modal__btn host-modal__btn--primary" onClick={() => { setLoading(true); fetchData(); }}>
              Retry
            </button>
          </div>
        )}
        <Collection loading={loading} label="Loading vacancies" empty="No active vacancies found. Check back later!">
          {vacancies.map(vacancy => (
            <article key={vacancy._id} className="collection-card">
              <div className="collection-content">
                <div className="vacancy-header">
                  <div className="collection-byline">
                    <ClubMark club={vacancy.clubId} />
                    {vacancy.clubId?.name || vacancy.type || 'Role'}
                  </div>
                  {vacancy.status && <span className="collection-tag">{vacancy.status}</span>}
                </div>
                <div>
                  {vacancy.type && vacancy.clubId?.name && <p className="collection-label">{vacancy.type}</p>}
                  <h2>{vacancy.title}</h2>
                </div>
                {vacancy.description && <p className="collection-copy">{vacancy.description}</p>}
                {applied[vacancy._id]?.interview?.date && (
                  <div className="collection-meta" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '4px', padding: '10px 12px', borderRadius: '10px', background: 'var(--card-2)', border: '1px solid var(--border)' }}>
                    <span style={{ fontWeight: 600, color: 'var(--ink)' }}>
                      <Clock size={14} /> Interview: {formatInterviewDate(applied[vacancy._id].interview.date)}
                      {applied[vacancy._id].interview.time ? ` at ${applied[vacancy._id].interview.time}` : ''}
                    </span>
                    {applied[vacancy._id].interview.link && (
                      <span>
                        <MapPin size={14} />
                        {isExternalHttpUrl(applied[vacancy._id].interview.link) ? (
                          <a href={applied[vacancy._id].interview.link} target="_blank" rel="noopener noreferrer" className="body-link">
                            {applied[vacancy._id].interview.link}
                          </a>
                        ) : applied[vacancy._id].interview.link}
                      </span>
                    )}
                  </div>
                )}
                <footer className="collection-footer">
                  <div className="vacancy-deadline">
                    <CalendarDays size={17} />
                    <div>
                      <span className="collection-label">Deadline</span>
                      <p>{vacancy.deadline ? new Date(vacancy.deadline).toLocaleDateString('en', {
                        month: 'short', day: 'numeric', year: 'numeric'
                      }) : 'Not specified'}</p>
                    </div>
                  </div>
                <CollectionAction done={Boolean(applied[vacancy._id])} completedLabel={applied[vacancy._id]?.status || 'Applied'}
                    onClick={() => handleOpenApplication(vacancy)}>
                    Apply Now
                  </CollectionAction>
                </footer>
              </div>
            </article>
          ))}
        </Collection>

        {/* Application Form Modal */}
        {selectedVacancy && (
          <div className="host-modal__overlay" style={{ backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', background: 'var(--scrim)', padding: '12px' }} onClick={() => setSelectedVacancy(null)}>
            <div className="host-modal" role="dialog" aria-modal="true" aria-label={selectedVacancy.title} style={{ maxWidth: '600px', padding: 'clamp(20px, 4vw, 32px)' }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px' }}>Apply for {selectedVacancy.title}</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Fill out the application form carefully.</p>
                </div>
                <button aria-label="Close application" onClick={() => setSelectedVacancy(null)} style={{ background: 'var(--bg-tertiary)', border: 'none', width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleApplySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {selectedVacancy.formId ? (
                <DynamicFormFiller form={selectedVacancy.formId} answers={answers} setAnswers={setAnswers} fieldErrors={fieldErrors} />
                ) : (
                  <div className="host-modal__field" style={{ marginBottom: '24px' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>No dynamic form attached to this vacancy. You can proceed to apply.</p>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                  <button type="button" className="host-modal__btn host-modal__btn--secondary" style={{ flex: 1 }} onClick={() => setSelectedVacancy(null)}>Cancel</button>
                  <button type="submit" className="host-modal__btn host-modal__btn--primary" style={{ flex: 1 }} disabled={submitting}>
                    {submitting ? (
                      <LatticeLoader status="working" label="Submitting" pattern="orbit" grid={3} shape="round" cellSize={4} gap={2} fontSize={13} step={90} idleOpacity={0.15} showTimer={false} color="currentColor" />
                    ) : 'Submit Application'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  export default StudentRecruitments;
