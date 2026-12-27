import { useState, useEffect } from 'react';
import { Eye, Check, X, FileText, Download, Calendar, Clock } from 'lucide-react';
import * as XLSX from 'xlsx';
import HostModal from '../components/HostModal';
import HostPageHeader from '../components/HostPageHeader';
import HostSearchBar from '../components/HostSearchBar';
import HostDataTable from '../components/HostDataTable';
import HostPagination from '../components/HostPagination';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';
import { appendFormAnswers } from '../utils/exportAnswers';
import { assetUrl } from '../data/studentDashboard';
import { formatInterviewDate } from '../utils/formatters';

function HostApplicants() {
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [busyAppId, setBusyAppId] = useState(null);
  const [isScheduling, setIsScheduling] = useState(false);
  const { addToast } = useToast();
  const pageSize = 10;

  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [resumeModal, setResumeModal] = useState(null);
  const [answersModal, setAnswersModal] = useState(null);
  const [interviewModal, setInterviewModal] = useState(null);
  
  useEffect(() => {
    fetchApplicants();
  }, []);

  const fetchApplicants = async () => {
    setLoadError(false);
    try {
      const { data } = await api.get('/applications/club');
      setApplicants(data);
    } catch (err) {
      setLoadError(true);
      addToast('Failed to load applicants', 'error');
    } finally {
      setLoading(false);
    }
  };

  const roles = [...new Set(applicants.map(a => a.recruitmentId?.title))].filter(Boolean);

  const filtered = applicants.filter(
    (a) => {
      const studentName = (a.studentId?.name || '').toLowerCase();
      const roleName = (a.recruitmentId?.title || '').toLowerCase();
      
      return (
        (studentName.includes(search.toLowerCase()) || roleName.includes(search.toLowerCase())) &&
        (roleFilter === '' || a.recruitmentId?.title === roleFilter) &&
        (statusFilter === '' || a.status === statusFilter)
      );
    }
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleStatusChange = async (id, newStatus, name) => {
    if (busyAppId === id) return;
    setBusyAppId(id);
    try {
      await api.put(`/applications/${id}/status`, { status: newStatus });
      setApplicants(prev => prev.map(a => a._id === id ? { ...a, status: newStatus } : a));
      addToast(`${name} has been ${newStatus}.`, newStatus === 'Accepted' ? 'success' : 'info');
    } catch (err) {
      addToast('Failed to update status', 'error');
    } finally {
      setBusyAppId(null);
    }
  };
  
  const handleSetInterview = async (e) => {
    e.preventDefault();
    if (isScheduling || !interviewModal?._id) return;
    const formData = new FormData(e.target);
    const payload = Object.fromEntries(formData);
    setIsScheduling(true);
    try {
      const { data } = await api.put(`/applications/${interviewModal._id}/interview`, payload);
      const nextStatus = data?.status || 'Interview Scheduled';
      setApplicants(prev => prev.map(a => a._id === interviewModal._id ? { ...a, interview: payload, status: nextStatus } : a));
      addToast('Interview scheduled successfully!', 'success');
      setInterviewModal(null);
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to schedule interview', 'error');
    } finally {
      setIsScheduling(false);
    }
  };
  
  const exportToExcel = () => {
    const exportData = filtered.map(a => {
      const baseData = {
        'Name': a.studentId?.name || 'Unknown',
        'Contact Number': a.studentId?.contactNumber || 'N/A',
        'Email': a.studentId?.email || 'N/A',
        'Role': a.recruitmentId?.title || 'Unknown',
        'Submission Date': new Date(a.createdAt).toLocaleDateString(),
        'Status': a.status
      };
      
      appendFormAnswers(baseData, a.formResponseId);
      
      return baseData;
    });
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Applicants");
    XLSX.writeFile(workbook, "clubora_applicants.xlsx");
    addToast('Excel file downloaded', 'success');
  };

  const columns = ['Applicant', 'Applied Role', 'Submission Date', 'Status', 'Actions', 'Interview Details', 'Hiring Status'];

  const renderRow = (applicant) => {
    const student = applicant.studentId || {};
    const roleTitle = applicant.recruitmentId?.title || 'Unknown';
    const subDate = new Date(applicant.createdAt).toLocaleDateString();

    return (
      <tr key={applicant._id} className={applicant.status !== 'Pending' ? `host-applicants__status--${applicant.status.toLowerCase().replace(/\s+/g, '-')}` : ''}>
        <td data-label={columns[0]}>
          <div className="host-data-table__participant">
            <div className="host-data-table__participant-avatar">{student.name ? student.name.substring(0, 2).toUpperCase() : 'ST'}</div>
            <div className="host-data-table__participant-info">
              <span className="host-data-table__participant-name">{student.name || 'Unknown'}</span>
              <span className="host-data-table__participant-email">{student.email || 'N/A'}</span>
            </div>
          </div>
        </td>
        <td data-label={columns[1]}>
          <span className="host-applicants__role-badge">{roleTitle}</span>
        </td>
        <td data-label={columns[2]} className="host-applicants__date">{subDate}</td>
        <td data-label={columns[3]}>
          {(() => {
            const displayStatus = applicant.status;
            if (displayStatus !== 'Pending') {
              const Icon = displayStatus === 'Shortlisted' || displayStatus === 'Hired' || displayStatus === 'Accepted' || displayStatus === 'Interviewed'
                ? Check
                : displayStatus === 'Interview Scheduled'
                  ? Calendar
                  : X;
              return (
                <span className={`host-applicants__status-label host-applicants__status-label--${displayStatus.toLowerCase().replace(/\s+/g, '-')}`}>
                  <Icon size={12} strokeWidth={2.2} />
                  {displayStatus}
                </span>
              );
            }
            return (
              <span className="host-applicants__status-label" style={{ color: 'var(--text-muted)' }}>
                <Clock size={12} strokeWidth={2} />
                Pending
              </span>
            );
          })()}
        </td>
        <td data-label={columns[4]}>
          <div className="host-applicants__actions">
            {(applicant.formResponseId?.answers && applicant.formResponseId.answers.length > 0) && (
              <button 
                className="host-data-table__action-btn" 
                aria-label="View Application"
                title="View Application"
                onClick={() => setAnswersModal(applicant)}
              >
                <FileText size={15} />
              </button>
            )}

            {applicant.status !== 'Hired' && applicant.status !== 'Not Hired' && applicant.status !== 'Not Shortlisted' && applicant.status !== 'Accepted' && applicant.status !== 'Rejected' && (
              <>
                {applicant.status === 'Pending' && (
                  <>
                    <button
                      className="host-data-table__action-btn host-data-table__action-btn--success"
                      aria-label="Shortlist"
                      onClick={() => handleStatusChange(applicant._id, 'Shortlisted', student.name)}
                    >
                      <Check size={14} strokeWidth={2} />
                      Shortlist
                    </button>
                    <button
                      className="host-data-table__action-btn"
                      aria-label="Not Shortlisted"
                      title="Not Shortlisted"
                      onClick={() => handleStatusChange(applicant._id, 'Not Shortlisted', student.name)}
                    >
                      <X size={15} />
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </td>
        <td data-label={columns[5]}>
          {applicant.interview ? (
            <div className="workspace-interview">
              <strong>Date:</strong> {formatInterviewDate(applicant.interview.date)}<br/>
              <strong>Time:</strong> {applicant.interview.time}<br/>
              <strong>Link or location</strong> {applicant.interview.link}
              {applicant.status === 'Interview Scheduled' && (
                <div style={{ marginTop: '6px' }}>
                  <button
                    type="button"
                    className="host-data-table__action-btn"
                    onClick={() => handleStatusChange(applicant._id, 'Interviewed', student.name)}
                  >
                    <Check size={12} strokeWidth={2.2} /> Mark Interviewed
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              className="host-data-table__action-btn"
              onClick={() => setInterviewModal(applicant)}
            >
              Schedule Interview
            </button>
          )}
        </td>
        <td data-label={columns[6]}>
          <div className="workspace-inline">
            {applicant.status !== 'Not Hired' && (
              <button
                onClick={() => handleStatusChange(applicant._id, applicant.status === 'Hired' ? (applicant.interview ? 'Interviewed' : 'Shortlisted') : 'Hired', student.name)}
                className="host-data-table__action-btn"
                aria-pressed={applicant.status === 'Hired'}
              >
                <Check size={12} strokeWidth={2.2} />
                Hired
              </button>
            )}
            {applicant.status !== 'Hired' && (
              <button
                onClick={() => handleStatusChange(applicant._id, applicant.status === 'Not Hired' ? (applicant.interview ? 'Interviewed' : 'Shortlisted') : 'Not Hired', student.name)}
                className="host-data-table__action-btn"
                aria-pressed={applicant.status === 'Not Hired'}
              >
                <X size={12} strokeWidth={2.2} />
                Not Hired
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="host-workspace host-records host-applicants">
      <HostPageHeader
        title={<>Recruitment <em>Applicants</em></>}
        subtitle="Review applications, schedule interviews and track hiring decisions."
        action={
          <button onClick={exportToExcel} className="host-modal__btn host-modal__btn--primary">
            <Download size={16} /> Export Excel
          </button>
        }
      />

      <div className="workspace-tools">
        <HostSearchBar
          placeholder="Search applicants or roles…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
          id="applicants-search"
        />
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={e => { setRoleFilter(e.target.value); setCurrentPage(1); }}
          className="host-tickets__filter"
        >
          <option value="">All Roles</option>
          {roles.map(role => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }}
          className="host-tickets__filter"
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Shortlisted">Shortlisted</option>
          <option value="Not Shortlisted">Not Shortlisted</option>
          <option value="Interview Scheduled">Interview Scheduled</option>
          <option value="Interviewed">Interviewed</option>
          <option value="Hired">Hired</option>
          <option value="Not Hired">Not Hired</option>
        </select>
      </div>

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading applicants...</div>
      ) : loadError ? (
        <div className="workspace-panel workspace-empty" role="alert">
          <p>Failed to load applicants.</p>
          <button type="button" className="host-modal__btn host-modal__btn--primary" onClick={() => { setLoading(true); fetchApplicants(); }}>
            Retry
          </button>
        </div>
      ) : (
        <>
          <HostDataTable
            columns={columns}
            data={paged}
            emptyMessage="No applicant records match your search terms."
            renderRow={renderRow}
          />
          <HostPagination
            currentPage={safePage}
            totalPages={totalPages}
            totalEntries={filtered.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </>
      )}



      <HostModal
        isOpen={!!answersModal}
        onClose={() => setAnswersModal(null)}
        title={`Application Details: ${answersModal?.studentId?.name}`}
      >
        {answersModal && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {answersModal.formResponseId?.answers && answersModal.formResponseId.answers.length > 0 ? (
              answersModal.formResponseId.answers.map((ans, idx) => {
                const fieldDef = answersModal.formResponseId.formId?.fields?.find(f => f.id === ans.fieldId);
                return (
                  <div key={idx} className="card-2">
                    <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>{fieldDef ? fieldDef.label : `Field ID: ${ans.fieldId}`}</span>
                    <span className="card-3" style={{ display: 'block', fontSize: '14px', color: 'var(--text)' }}>
                      {Array.isArray(ans.value) ? ans.value.join(', ') : (
                        typeof ans.value === 'string' && ans.value.startsWith('/uploads/') ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                            <a href={assetUrl(ans.value)} target="_blank" rel="noopener noreferrer" className="body-link">
                              Open Uploaded File
                            </a>
                          </div>
                        ) : (
                          typeof ans.value === 'object' ? JSON.stringify(ans.value) : String(ans.value)
                        )
                      )}
                    </span>
                  </div>
                );
              })
            ) : (
              <p style={{ color: 'var(--text-secondary)' }}>No dynamic form responses found.</p>
            )}
            
            {answersModal.resume && (
              <div className="card-2">
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Resume</span>
                <a href={assetUrl(answersModal.resume)} target="_blank" rel="noopener noreferrer" className="host-modal__btn host-modal__btn--primary" style={{ display: 'inline-flex', padding: '8px 16px', textDecoration: 'none' }}>
                  View Resume (PDF)
                </a>
              </div>
            )}
          </div>
        )}
      </HostModal>

      {/* Schedule Interview Modal */}
      <HostModal
        isOpen={!!interviewModal}
        onClose={() => setInterviewModal(null)}
        title={`Schedule Interview: ${interviewModal?.studentId?.name}`}
        footer={
          <>
            <button type="button" className="host-modal__btn host-modal__btn--secondary" onClick={() => setInterviewModal(null)}>Cancel</button>
            <button type="button" disabled={isScheduling} className="host-modal__btn host-modal__btn--primary" onClick={() => document.getElementById('interview-form').requestSubmit()}>
              {isScheduling ? 'Scheduling...' : 'Set Interview'}
            </button>
          </>
        }
      >
        <form id="interview-form" onSubmit={handleSetInterview}>
          <div className="host-modal__field">
            <label className="host-modal__label">Interview Date</label>
            <input type="date" name="date" className="host-modal__input" required />
          </div>
          <div className="host-modal__field">
            <label className="host-modal__label">Interview Time</label>
            <input type="time" name="time" className="host-modal__input" required />
          </div>
          <div className="host-modal__field">
            <label className="host-modal__label">Meeting Link / Location</label>
            <input type="text" name="link" className="host-modal__input" placeholder="e.g. Google Meet link or Room 302" required />
          </div>
        </form>
      </HostModal>

    </div>
  );
}

export default HostApplicants;
