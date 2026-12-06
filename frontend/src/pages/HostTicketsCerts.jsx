import { useState, useEffect, useMemo } from 'react';
import { Upload, CheckCircle2, RefreshCcw, Trash2, Award, QrCode } from 'lucide-react';
import HostPageHeader from '../components/HostPageHeader';
import HostSearchBar from '../components/HostSearchBar';
import HostDataTable from '../components/HostDataTable';
import HostPagination from '../components/HostPagination';
import LatticeLoader from '../components/LatticeLoader';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

function HostTicketsCerts() {
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('All Events');
  const [currentPage, setCurrentPage] = useState(1);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bulkIssuing, setBulkIssuing] = useState(false);
  const [issuingCertId, setIssuingCertId] = useState(null);
  const { addToast } = useToast();
  const pageSize = 10;

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const fetchRegistrations = async () => {
    try {
      const { data } = await api.get('/events/registrations/club');
      setRegistrations(data);
    } catch (err) {
      addToast('Failed to load tickets', 'error');
    } finally {
      setLoading(false);
    }
  };

  const uniqueEvents = useMemo(() => {
    const events = new Set(registrations.map(t => t.eventId?.title).filter(Boolean));
    return ['All Events', ...Array.from(events)];
  }, [registrations]);

  const filtered = registrations.filter((t) => {
    const studentName = (t.studentId?.name || '').toLowerCase();
    const regNumber = (t.studentId?.regNumber || '').toLowerCase();
    const eventName = t.eventId?.title || 'Unknown';

    const matchesSearch = studentName.includes(search.toLowerCase()) || regNumber.includes(search.toLowerCase());
    const matchesEvent = eventFilter === 'All Events' || eventName === eventFilter;
    return matchesSearch && matchesEvent;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleIssueQR = async (e, id, name) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('qrTicket', file);

    try {
      const { data } = await api.post(`/events/registrations/${id}/qr-ticket`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setRegistrations(prev => prev.map(t => t._id === id ? { ...t, qrTicket: data.qrTicket } : t));
      addToast(`QR Entry Pass issued for ${name}`, 'success');
    } catch (err) {
      addToast(`Failed to issue QR for ${name}`, 'error');
    }
  };

  const handleDeleteQR = async (id, name) => {
    if (!window.confirm(`Are you sure you want to completely remove the QR pass for ${name}?`)) return;
    try {
      await api.delete(`/events/registrations/${id}/qr-ticket`);
      setRegistrations(prev => prev.map(t => t._id === id ? { ...t, qrTicket: null } : t));
      addToast(`QR Entry Pass removed for ${name}`, 'success');
    } catch (err) {
      addToast(`Failed to remove QR for ${name}`, 'error');
    }
  };

  const handleDeleteCertificate = async (id, name) => {
    if (!window.confirm(`Are you sure you want to completely remove the certificate for ${name}?`)) return;
    try {
      await api.delete(`/events/registrations/${id}/certificate`);
      setRegistrations(prev => prev.map(t => t._id === id ? { ...t, certificate: null } : t));
      addToast(`Certificate removed for ${name}`, 'success');
    } catch (err) {
      addToast(`Failed to remove Certificate for ${name}`, 'error');
    }
  };

  const handleIssueSingleCertificate = async (id, name) => {
    setIssuingCertId(id);
    try {
      const { data } = await api.post(`/events/registrations/${id}/issue-certificate`);
      setRegistrations(prev => prev.map(t => t._id === id ? { ...t, certificate: data.certificate } : t));
      addToast(`Certificate generated and issued for ${name || 'participant'}!`, 'success');
    } catch (err) {
      addToast(err.response?.data?.error?.message || `Failed to issue certificate for ${name}`, 'error');
    } finally {
      setIssuingCertId(null);
    }
  };

  const handleBulkIssue = async () => {
    let endpoint = '';
    let targetEventTitle = '';

    if (eventFilter !== 'All Events') {
      const match = registrations.find(r => r.eventId?.title === eventFilter);
      const targetEventId = match?.eventId?._id;
      if (!targetEventId) {
        addToast('Please select a specific event from the filter to issue certificates.', 'error');
        return;
      }
      endpoint = `/events/${targetEventId}/bulk-certificates`;
      targetEventTitle = eventFilter;
    } else {
      endpoint = '/events/bulk-certificates/all';
      targetEventTitle = 'all attendees across all events';
    }

    setBulkIssuing(true);
    try {
      const { data } = await api.post(endpoint);
      addToast(data.message || `Certificates generated for ${targetEventTitle}!`, 'success');
      await fetchRegistrations();
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to bulk issue certificates', 'error');
    } finally {
      setBulkIssuing(false);
    }
  };

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

  const columns = ['Participant', 'Event', 'QR Entry Pass', 'Certificate'];

  const renderRow = (ticket) => {
    const student = ticket.studentId || {};
    const eventName = ticket.eventId?.title || 'Unknown';

    return (
      <tr key={ticket._id}>
        <td>
          <div className="host-data-table__participant">
            <div className="host-data-table__participant-avatar">{student.name ? student.name.substring(0, 2).toUpperCase() : 'ST'}</div>
            <div className="host-data-table__participant-info">
              <span className="host-data-table__participant-name">{student.name || 'Unknown'}</span>
              <span className="host-data-table__participant-email">{student.email || 'N/A'}</span>
              <span className="host-data-table__participant-email">{student.regNumber || 'N/A'}</span>
            </div>
          </div>
        </td>
        <td className="host-tickets__event-name">{eventName}</td>
        <td>
          <div className="host-tickets__status-cell">
            {ticket.qrTicket ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <a href={ticket.qrTicket.startsWith('data:') ? ticket.qrTicket : `${apiBase}${ticket.qrTicket}`} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                  <span className="host-data-table__status-badge host-data-table__status-badge--issued" style={{ cursor: 'pointer' }}>
                    <CheckCircle2 size={12} strokeWidth={2.5} />
                    View Pass
                  </span>
                </a>
                <label style={{ cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Replace QR Pass">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => handleIssueQR(e, ticket._id, student.name)}
                  />
                  <RefreshCcw size={14} />
                </label>
                <button
                  onClick={() => handleDeleteQR(ticket._id, student.name)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  title="Remove QR Pass"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ) : (
              <label className="host-tickets__upload-btn" style={{ cursor: 'pointer' }}>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => handleIssueQR(e, ticket._id, student.name)}
                />
                <Upload size={14} strokeWidth={2} />
                Upload QR
              </label>
            )}
          </div>
        </td>
        <td>
          <div className="host-tickets__status-cell">
            {ticket.certificate ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <a href={ticket.certificate.startsWith('http') ? ticket.certificate : `${apiBase}${ticket.certificate}`} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                  <span className="host-data-table__status-badge host-data-table__status-badge--issued" style={{ cursor: 'pointer' }}>
                    <CheckCircle2 size={12} strokeWidth={2.5} />
                    View Cert
                  </span>
                </a>
                <button
                  onClick={() => handleDeleteCertificate(ticket._id, student.name)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  title="Remove Certificate"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="host-data-table__status-badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}>
                  Not Issued
                </span>
                <button
                  onClick={() => handleIssueSingleCertificate(ticket._id, student.name)}
                  disabled={issuingCertId === ticket._id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 8px',
                    fontSize: '11px',
                    fontWeight: 600,
                    borderRadius: '6px',
                    border: '1px solid var(--gold)',
                    background: 'var(--gold-soft)',
                    color: 'var(--gold)',
                    cursor: issuingCertId === ticket._id ? 'not-allowed' : 'pointer'
                  }}
                  title="Generate & Issue Certificate"
                >
                  <Award size={12} />
                  {issuingCertId === ticket._id ? 'Issuing...' : 'Issue Cert'}
                </button>
              </div>
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="host-tickets">
      <HostPageHeader
        title={<>Tickets &amp; Entry <em>Passes</em></>}
        subtitle="Manage automated QR entry passes and bulk-issue participation certificates."
        action={
          <button
            className="host-modal__btn host-modal__btn--primary"
            onClick={handleBulkIssue}
            disabled={bulkIssuing || registrations.length === 0}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              fontWeight: 600,
              cursor: bulkIssuing ? 'not-allowed' : 'pointer',
              opacity: bulkIssuing ? 0.7 : 1,
            }}
          >
            {bulkIssuing ? (
              <LatticeLoader
                status="working"
                label="Generating Certificates"
                pattern="orbit"
                grid={3}
                shape="round"
                cellSize={5}
                gap={2}
                fontSize={13}
                step={90}
                idleOpacity={0.15}
                showTimer={false}
                color="currentColor"
              />
            ) : (
              <>
                <Award size={18} />
                Generate & Issue to All Attendees
              </>
            )}
          </button>
        }
      />

      <div className="host-tickets__controls">
        <HostSearchBar
          placeholder="Search participant name or registration ID…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
          id="tickets-search"
        />
        <select
          className="host-tickets__filter"
          value={eventFilter}
          onChange={(e) => { setEventFilter(e.target.value); setCurrentPage(1); }}
          aria-label="Filter by event"
        >
          {uniqueEvents.map(evt => (
            <option key={evt} value={evt}>{evt}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px' }}>
          <LatticeLoader
            status="working"
            label="Loading tickets"
            pattern="orbit"
            grid={3}
            shape="round"
            cellSize={6}
            gap={2}
            fontSize={14}
            step={90}
            idleOpacity={0.15}
            showTimer
            color="var(--gold)"
          />
        </div>
      ) : (
        <>
          <HostDataTable
            columns={columns}
            data={paged}
            emptyMessage="No ticket records match your criteria."
            renderRow={renderRow}
          />
          <HostPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalEntries={filtered.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </div>
  );
}

export default HostTicketsCerts;
