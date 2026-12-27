import { useState, useEffect } from 'react';
import { FileText, Download, CheckCircle, Clock } from 'lucide-react';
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
import { isPdfAsset } from '../utils/formatters';

function HostRegistrations() {
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);
  const { addToast } = useToast();
  const pageSize = 10;

  const [eventFilter, setEventFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [modalData, setModalData] = useState(null);
  const [viewedScreenshots, setViewedScreenshots] = useState(new Set());

  const safeDateLabel = (value) => (value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString() : 'Unknown');

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const fetchRegistrations = async () => {
    setLoadError(false);
    try {
      const { data } = await api.get('/events/registrations/club');
      setRegistrations(data);
    } catch (err) {
      setLoadError(true);
      addToast('Failed to load registrations', 'error');
    } finally {
      setLoading(false);
    }
  };

  const events = [...new Set(registrations.map(r => r.eventId?.title))].filter(Boolean);
  const dates = [...new Set(registrations.map(r => safeDateLabel(r.createdAt)))].filter(d => d !== 'Unknown');

  const filtered = registrations.filter(
    (r) => {
      const studentName = (r.studentId?.name || '').toLowerCase();
      const eventName = (r.eventId?.title || '').toLowerCase();
      const regDate = safeDateLabel(r.createdAt);

      return (
        (studentName.includes(search.toLowerCase()) || eventName.includes(search.toLowerCase())) &&
        (eventFilter === '' || r.eventId?.title === eventFilter) &&
        (dateFilter === '' || regDate === dateFilter)
      );
    }
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportToExcel = () => {
    const exportData = filtered.map(r => {
      const baseData = {
        'Participant Name': r.studentId?.name || 'Unknown',
        'Email': r.studentId?.email || 'N/A',
        'Event Name': r.eventId?.title || 'Unknown',
        'Registration Date': safeDateLabel(r.createdAt),
        'Payment Verified': r.paymentVerified ? 'Yes' : 'No'
      };

      appendFormAnswers(baseData, r.formResponseId);

      return baseData;
    });
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Registrations");
    XLSX.writeFile(workbook, "clubora_registrations.xlsx");
    addToast('Excel file downloaded', 'success');
  };

  const handleVerifyPayment = async (id) => {
    if (verifyingId === id) return;
    setVerifyingId(id);
    try {
      await api.put(`/events/registrations/${id}/payment`);
      setRegistrations(prev => prev.map(r => r._id === id ? { ...r, paymentVerified: true } : r));
      addToast('Payment verified successfully!', 'success');
      setModalData(null);
    } catch (err) {
      addToast('Failed to verify payment', 'error');
    } finally {
      setVerifyingId(null);
    }
  };

  const columns = ['Participant', 'Event Name', 'Registration Date', 'Payment Status', 'Actions'];

  const renderRow = (reg) => {
    const student = reg.studentId || {};
    const eventName = reg.eventId?.title || 'Unknown';
    const regDate = safeDateLabel(reg.createdAt);

    return (
      <tr key={reg._id}>
        <td data-label={columns[0]}>
          <div className="host-data-table__participant">
            <div className="host-data-table__participant-avatar">{student.name ? student.name.substring(0, 2).toUpperCase() : 'ST'}</div>
            <div className="host-data-table__participant-info">
              <span className="host-data-table__participant-name">{student.name || 'Unknown'}</span>
              <span className="host-data-table__participant-email">{student.email || 'N/A'}</span>
            </div>
          </div>
        </td>
        <td data-label={columns[1]} className="host-registrations__event-name">{eventName}</td>
        <td data-label={columns[2]} className="host-registrations__date">{regDate}</td>
        <td data-label={columns[3]}>
          {reg.paymentVerified ? (
            <span className="rc-status-pill" style={{ color: 'var(--ink)' }}>
              <CheckCircle size={14} /> Verified
            </span>
          ) : reg.eventId?.isPaid ? (
            <span className="rc-status-pill" style={{ color: 'var(--text-muted)' }}>
              <Clock size={14} /> Pending
            </span>
          ) : (
            <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>N/A (Free)</span>
          )}
        </td>
        <td data-label={columns[4]}>
          <div className="workspace-inline">
            <button
              className="host-data-table__action-btn"
              aria-label="View Details"
              title="View Details"
              onClick={() => setModalData(reg)}
            >
              <FileText size={14} /> Details
            </button>

            {(() => {
              const screenshotUrl = reg.paymentScreenshot;

              return screenshotUrl ? (
                <>
                  <a
                    href={assetUrl(screenshotUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="host-data-table__action-btn"
                    title="View Screenshot"
                    aria-label="View payment screenshot"
                    onClick={() => {
                      setViewedScreenshots(prev => {
                        const newSet = new Set(prev);
                        newSet.add(reg._id);
                        return newSet;
                      });
                    }}
                  >
                    <img src={assetUrl(screenshotUrl)} alt="Payment" style={{ width: '16px', height: '16px', objectFit: 'cover', borderRadius: '2px' }} />
                  </a>
                  {(!reg.paymentVerified || reg.paymentVerified === false) && viewedScreenshots.has(reg._id) && (
                    <button
                      className="host-data-table__action-btn"
                      aria-label="Verify Payment"
                      title="Verify Payment"
                      disabled={verifyingId === reg._id}
                      onClick={() => handleVerifyPayment(reg._id)}
                    >
                      <CheckCircle size={14} strokeWidth={2} />
                      {verifyingId === reg._id ? 'Verifying...' : 'Verify'}
                    </button>
                  )}
                </>
              ) : null;
            })()}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="host-workspace host-records host-registrations">
      <HostPageHeader
        title={<>Registration <em>Ledger</em></>}
        subtitle="Find registrations, review responses and verify event payments."
        action={
          <button onClick={exportToExcel} className="host-modal__btn host-modal__btn--primary">
            <Download size={16} /> Export Excel
          </button>
        }
      />

      <div className="workspace-tools">
        <HostSearchBar
          placeholder="Search registrations or events…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
          id="registrations-search"
        />
        <select
          aria-label="Filter by event"
          value={eventFilter}
          onChange={e => { setEventFilter(e.target.value); setCurrentPage(1); }}
          className="host-tickets__filter"
        >
          <option value="">All Events</option>
          {events.map(ev => <option key={ev} value={ev}>{ev}</option>)}
        </select>
        <select
          aria-label="Filter by date"
          value={dateFilter}
          onChange={e => { setDateFilter(e.target.value); setCurrentPage(1); }}
          className="host-tickets__filter"
        >
          <option value="">All Dates</option>
          {dates.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading registrations...</div>
      ) : loadError ? (
        <div className="workspace-panel workspace-empty" role="alert">
          <p>Failed to load registrations.</p>
          <button type="button" className="host-modal__btn host-modal__btn--primary" onClick={() => { setLoading(true); fetchRegistrations(); }}>
            Retry
          </button>
        </div>
      ) : (
        <>
          <HostDataTable
            columns={columns}
            data={paged}
            emptyMessage="No registration records match your search terms."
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

      {/* Registration Details Modal */}
      <HostModal
        isOpen={!!modalData}
        onClose={() => setModalData(null)}
        title={`Registration Details: ${modalData?.studentId?.name}`}
        footer={
          <>
            <button type="button" className="host-modal__btn host-modal__btn--secondary" onClick={() => setModalData(null)}>Close</button>
            {modalData?.eventId?.isPaid && !modalData?.paymentVerified && (
                <button type="button" disabled={verifyingId === modalData._id} className="host-modal__btn host-modal__btn--primary" onClick={() => handleVerifyPayment(modalData._id)}>
                  {verifyingId === modalData._id ? 'Verifying...' : 'Confirm Payment'}
                </button>
            )}
          </>
        }
      >
        {modalData && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {modalData.formResponseId?.answers && modalData.formResponseId.answers.length > 0 ? (
              <div style={{ marginTop: '16px' }}>
                <h4 style={{ marginBottom: '12px', fontSize: '14px', color: 'var(--text-primary)' }}>Registration Form Responses</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {
                    modalData.formResponseId.answers.map((ans, idx) => {
                      const fieldDef = modalData.formResponseId.formId?.fields?.find(f => f.id === ans.fieldId);
                      const isUpload = typeof ans.value === 'string' && ans.value.startsWith('/uploads/');
                      const resolvedUrl = isUpload ? assetUrl(ans.value) : null;
                      return (
                        <div key={idx} className="card-2">
                          <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>{fieldDef ? fieldDef.label : `Field ID: ${ans.fieldId}`}</span>
                          <span className="card-3" style={{ display: 'block', fontSize: '14px', color: 'var(--text)' }}>
                            {Array.isArray(ans.value) ? ans.value.join(', ') : isUpload ? (
                              <a href={resolvedUrl} target="_blank" rel="noopener noreferrer" className="body-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <FileText size={14} />
                                {isPdfAsset(ans.value) ? 'Open Uploaded PDF Attachment' : 'View Uploaded Attachment'}
                              </a>
                            ) : (typeof ans.value === 'object' ? JSON.stringify(ans.value) : String(ans.value))}
                          </span>
                        </div>
                      );
                    })
                  }
                </div>
              </div>
            ) : (
              <div style={{ padding: '16px', color: 'var(--text-secondary)' }}>No dynamic form responses found.</div>
            )}

            {modalData.eventId?.isPaid && modalData.eventId?.fee > 0 && (
              <div className="card-2">
                <h4 style={{ marginBottom: '12px', fontSize: '14px', color: 'var(--ink)' }}>Payment Verification Details</h4>
                <div style={{ marginBottom: '8px' }}>
                  <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Event Fee</span>
                  <span style={{ fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>₹{modalData.eventId.fee}</span>
                </div>
                {modalData.paymentScreenshot && (
                  <div style={{ marginTop: '16px' }}>
                    <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Student Uploaded Screenshot</span>
                    <a href={assetUrl(modalData.paymentScreenshot)} target="_blank" rel="noopener noreferrer" className="card-3" style={{ display: 'block', transition: 'transform 200ms ease, border-color 200ms ease', textDecoration: 'none' }} onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.borderColor = 'var(--border-strong)'; }} onMouseOut={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
                      <img src={assetUrl(modalData.paymentScreenshot)} alt="Payment Proof" style={{ width: '100%', height: '200px', objectFit: 'contain', borderRadius: 'var(--radius-sm)' }} />
                      <div style={{ padding: '8px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                        <FileText size={14} /> View Full Image
                      </div>
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </HostModal>

    </div>
  );
}

export default HostRegistrations;
