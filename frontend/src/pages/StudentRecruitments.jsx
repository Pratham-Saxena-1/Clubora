import { useState, useEffect } from 'react';
import { CalendarDays, X } from 'lucide-react';
import { ClubMark, Collection, CollectionAction } from '../components/StudentCollection';
import StudentPageHeader from '../components/StudentPageHeader';
import LatticeLoader from '../components/LatticeLoader';
import DynamicFormFiller from '../components/DynamicFormFiller';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

function StudentRecruitments() {
  const [vacancies, setVacancies] = useState([]);
  const [applied, setApplied] = useState({});
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Application Modal state
  const [selectedVacancy, setSelectedVacancy] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const { addToast } = useToast();

  useEffect(() => {
    if (user?.id) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const [vacRes, appRes] = await Promise.all([
        api.get('/recruitments'),
        api.get(`/applications/student/${user.id}`)
      ]);
      setVacancies(vacRes.data);

      const appliedMap = {};
      appRes.data.forEach(app => {
        appliedMap[app.recruitmentId?._id || app.recruitmentId] = true;
      });
      setApplied(appliedMap);
    } catch (err) {
      addToast('Failed to load recruitments', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenApplication = (vacancy) => {
    setSelectedVacancy(vacancy);
    setAnswers({});
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const apiFormData = new FormData();

      // If there is any file inside answers (which happens for file_upload fields in DynamicFormFiller)
      // For now, the backend formController JSON parses answers. We need to handle file uploads carefully.
      // But we can just send it as normal, since the backend handles it. Wait, if answers contains a File object, JSON.stringify will fail or omit it.
      // DynamicFormFiller sets the file to the answers map.
      // Let's pass the file separately if there's a file, or if there's multiple files, we'd need to modify the backend.
      // For simplicity, we just send answers as JSON. If the user uploads a resume using the dynamic form, they can provide a Google Drive link, OR we just let the frontend send it if it's not a file.
      // Actually, my dynamic form sets the file object directly in the answers map.
      // A better way is to loop over answers and append files individually if they are File objects.
      const formattedAnswers = [];
      Object.keys(answers).forEach(key => {
        if (answers[key] instanceof File) {
          apiFormData.append('file', answers[key]); // Append single file as 'file'
          formattedAnswers.push({ fieldId: key, value: answers[key].name }); // store the file name or something in the answers
        } else {
          formattedAnswers.push({ fieldId: key, value: answers[key] });
        }
      });

      apiFormData.append('contextType', 'Recruitment');
      apiFormData.append('contextId', selectedVacancy._id);
      apiFormData.append('formId', selectedVacancy.formId?._id || selectedVacancy.formId);
      apiFormData.append('answers', JSON.stringify(formattedAnswers));

      if (selectedVacancy.formId) {
        await api.post(`/forms/${selectedVacancy.formId._id || selectedVacancy.formId}/submit`, apiFormData);
      } else {
        apiFormData.append('recruitmentId', selectedVacancy._id);
        await api.post('/applications', apiFormData);
      }

      setApplied(prev => ({ ...prev, [selectedVacancy._id]: true }));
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
                <CollectionAction done={applied[vacancy._id]} completedLabel="Applied"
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
                <DynamicFormFiller form={selectedVacancy.formId} answers={answers} setAnswers={setAnswers} />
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
