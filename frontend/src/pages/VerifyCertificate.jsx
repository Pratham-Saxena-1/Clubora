import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShieldCheck, Award, Calendar, Building2, Download, Share2, ExternalLink, Check, AlertCircle } from 'lucide-react';
import CluboraMark from '../components/CluboraMark';
import LatticeLoader from '../components/LatticeLoader';
import api from '../api/axios';

export default function VerifyCertificate() {
  const { id } = useParams();
  const [certData, setCertData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const fetchCertificate = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/certificates/verify/${id}`);
      setCertData(data.certificate);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Certificate not found or ID is invalid.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificate();
  }, [id]);

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getLinkedInCertUrl = () => {
    if (!certData) return '#';
    const dateObj = certData.issueDate ? new Date(certData.issueDate) : new Date();
    const params = new URLSearchParams({
      startTask: 'CERTIFICATION_NAME',
      name: certData.title || 'Certificate of Participation',
      organizationName: certData.club?.name || 'Clubora',
      issueYear: String(dateObj.getFullYear()),
      issueMonth: String(dateObj.getMonth() + 1),
      certUrl: window.location.href,
      certId: String(certData.id || id)
    });
    return `https://www.linkedin.com/profile/add?${params.toString()}`;
  };

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

  if (loading) {
    return (
      <div className="ink-landscape" style={{ position: 'relative', isolation: 'isolate', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'var(--text)' }}>
        <LatticeLoader
          status="working"
          label="Verifying credential authenticity"
          pattern="orbit"
          grid={3}
          shape="round"
          cellSize={7}
          gap={2}
          fontSize={15}
          step={90}
          idleOpacity={0.15}
          showTimer
          color="var(--text)"
        />
      </div>
    );
  }

  if (error || !certData) {
    return (
      <div className="ink-landscape" style={{ position: 'relative', isolation: 'isolate', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: '20px' }}>
        <div className="card-1" style={{ maxWidth: '480px', width: '100%', textAlign: 'center' }}>
          <AlertCircle size={48} style={{ color: 'var(--ink)', margin: '0 auto 14px' }} />
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'var(--card-3)', border: '1px solid var(--border-strong)', borderRadius: '9999px', padding: '4px 12px', fontSize: '12px', fontWeight: 600, color: 'var(--text)', marginBottom: '12px' }}>
            Error: Unverified Credential
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: 400, marginBottom: '8px', color: 'var(--ink)' }}>Verification Failed</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.6, marginBottom: '24px' }}>
            {error || 'This credential could not be found or has been revoked.'}
          </p>
          <Link to="/" className="host-modal__btn host-modal__btn--primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>
            Back to Clubora Home
          </Link>
        </div>
      </div>
    );
  }

  const formattedDate = certData.issueDate
    ? new Date(certData.issueDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : 'N/A';

  return (
    <div className="ink-landscape" style={{ position: 'relative', isolation: 'isolate', minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)', padding: '32px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>

      {/* Top Navbar */}
      <header style={{ width: '100%', maxWidth: '780px', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', background: 'var(--nav)', border: '1px solid var(--border)', borderRadius: '12px', padding: '12px 20px' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <CluboraMark />
          <span className="host-sidebar__brand-text">Clubora</span>
        </Link>
        <span style={{ fontSize: '12px', background: 'var(--card-3)', color: 'var(--ink)', border: '1px solid var(--border-strong)', padding: '5px 12px', borderRadius: '9999px', fontFamily: 'var(--font-label)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <ShieldCheck size={14} /> Verified Credential
        </span>
      </header>

      {/* Main Verification Card */}
      <main className="card-1" style={{ width: '100%', maxWidth: '780px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

        {/* Verified Banner */}
        <div className="card-2" style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontFamily: 'var(--font-label)', fontSize: '12px', fontWeight: 600, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.12em' }}>Official Credential Verification</span>
            <h1 className="host-page-header__title">Verified <em>Achievement</em></h1>
          </div>
          <div className="card-3" style={{ width: '48px', height: '48px', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, padding: 0 }}>
            <Award size={26} />
          </div>
        </div>

        {/* Content Body */}
        <div className="card-2" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Recipient Details */}
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Awarded To</span>
            <h2 style={{ fontSize: '1.9rem', fontWeight: 400, margin: '4px 0', color: 'var(--ink)' }}>{certData.student?.name}</h2>
            {certData.student?.regNumber && (
              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Registration Number: {certData.student.regNumber}</span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <div className="card-3">
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Event / Program</span>
              <div style={{ fontWeight: 600, fontSize: '15px', color: 'var(--ink)', marginTop: '4px' }}>
                {certData.event?.title || certData.title}
              </div>
            </div>

            <div className="card-3">
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Issuing Organization</span>
              <div style={{ fontWeight: 600, fontSize: '15px', color: 'var(--ink)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Building2 size={16} style={{ color: 'var(--accent)' }} />
                {certData.club?.name}
              </div>
            </div>

            <div className="card-3">
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Date Issued</span>
              <div style={{ fontWeight: 600, fontSize: '15px', color: 'var(--ink)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Calendar size={16} style={{ color: 'var(--accent)' }} />
                {formattedDate}
              </div>
            </div>

            <div className="card-3">
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Credential ID</span>
              <div style={{ fontWeight: 500, fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px', fontFamily: 'var(--font-body)' }}>
                {certData.id || id}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
            {certData.fileUrl && (
              <a
                href={certData.fileUrl.startsWith('http') ? certData.fileUrl : `${apiBase}${certData.fileUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="host-modal__btn host-modal__btn--primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none', padding: '12px 20px', fontWeight: 600 }}
              >
                <Download size={18} />
                Download Original Certificate
              </a>
            )}

            <a
              href={getLinkedInCertUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="host-modal__btn host-modal__btn--secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none', padding: '12px 20px', fontWeight: 600 }}
            >
              <ExternalLink size={18} />
              Add to LinkedIn Profile
            </a>

            <button
              onClick={copyShareLink}
              className="host-modal__btn host-modal__btn--secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 18px', fontWeight: 600 }}
            >
              {copied ? <Check size={18} style={{ color: 'var(--ink)' }} /> : <Share2 size={18} />}
              {copied ? 'Success: Link Copied' : 'Share Link'}
            </button>
          </div>
        </div>

        {/* Footer verification note */}
        <div className="card-3" style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span>Issued via Clubora Authenticated Credential Protocol</span>
          <span>Status: Valid & Active</span>
        </div>
      </main>

      <footer style={{ marginTop: '32px', fontSize: '12px', color: 'var(--text-muted)' }}>
        © {new Date().getFullYear()} Clubora · Campus Club & Event Management Platform
      </footer>
    </div>
  );
}
