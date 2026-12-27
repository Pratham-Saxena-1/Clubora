import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Send, CheckCircle, Clock, Zap, Building2, MessageSquare, ChevronDown, Copy, Check,
  Sparkles, ShieldCheck, Inbox, Star, ArrowRight, RefreshCw
} from 'lucide-react';
import { Collection } from '../components/StudentCollection';
import HostModal from '../components/HostModal';
import './StudentSupport.css';
import StudentPageHeader from '../components/StudentPageHeader';
import LatticeLoader from '../components/LatticeLoader';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';
import { formatTicketRef } from '../utils/formatters';

const supportCategories = [
  'Event Participation',
  'Recruitment Status',
  'Payment Issue',
  'Technical Glitch',
  'Other'
];

const faqs = [
  {
    q: 'How do I verify an event payment?',
    a: 'When registering for a paid event, upload your payment screenshot. If verification is delayed, submit an inquiry under "Payment Issue" with your transaction reference number for immediate host review.'
  },
  {
    q: 'When are recruitment drive results published?',
    a: 'Club coordinators typically publish interview shortlists within 3 to 5 business days after recruitment closes. You can monitor your status and interview details in real time in the Applications panel on your Student Dashboard.'
  },
  {
    q: 'Where do I find my event QR pass?',
    a: 'Once your registration is verified by the club host, an automated cryptographically signed QR ticket appears right on your Student Dashboard. Show this code at the venue scanner for entry.'
  },
  {
    q: 'How do I claim and verify event certificates?',
    a: 'After you attend an event and check-in via QR, organizers bulk-issue verifiable digital certificates. You can view and download them from Earned certificates on your Student Dashboard, and share them to LinkedIn from each certificate’s public verification page.'
  }
];

function parseInquiry(description = '') {
  const match = description.match(
    /^(?:Priority:\s*(.+?)\n)?(?:Category:\s*(.+?)\n)?(?:Club:\s*(.+?)\n)?\s*Message:\s*([\s\S]*)$/i
  );
  if (!match) {
    return { priority: null, category: null, club: null, body: description };
  }
  return {
    priority: match[1]?.trim() || null,
    category: match[2]?.trim() || null,
    club: match[3]?.trim() || null,
    body: match[4]?.trim() || description
  };
}

function StudentSupport() {
  const [clubs, setClubs] = useState([]);
  const [formData, setFormData] = useState({
    club: '',
    clubId: '',
    category: 'Event Participation',
    priority: 'Standard',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ticketRef, setTicketRef] = useState(null);
  const [activeTab, setActiveTab] = useState('new'); // 'new' | 'inquiries' | 'feedback'
  const [inquiryFilter, setInquiryFilter] = useState('all'); // 'all' | 'open' | 'resolved'
  const [myTickets, setMyTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [copiedRef, setCopiedRef] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState(null);

  const { addToast } = useToast();

  const fetchMyTickets = useCallback(async () => {
    setLoadingTickets(true);
    try {
      const { data } = await api.get('/support/me');
      setMyTickets(Array.isArray(data) ? data : []);
    } catch {
      console.error('Failed to load student inquiries');
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const [{ data: clubData }, { data: ticketData }] = await Promise.all([
          api.get('/clubs'),
          api.get('/support/me')
        ]);
        if (!active) return;
        setClubs(Array.isArray(clubData) ? clubData : []);
        setMyTickets(Array.isArray(ticketData) ? ticketData : []);
      } catch {
        console.error('Failed to load initial support data');
      } finally {
        if (active) setLoadingTickets(false);
      }
    };
    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  // Strictly filter inquiries and feedback submissions
  const inquiries = myTickets.filter(t => t.type !== 'Feedback');
  const feedbacks = myTickets.filter(t => t.type === 'Feedback');
  const selectedTicket = selectedTicketId
    ? inquiries.find(t => t._id === selectedTicketId) || null
    : null;

  const filteredInquiries = inquiries.filter(t => {
    if (inquiryFilter === 'open') return t.status === 'Open' || t.status === 'In Progress';
    if (inquiryFilter === 'resolved') return t.status === 'Resolved';
    return true;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.clubId) {
      addToast('Please select a target club organizer.', 'error');
      return;
    }
    setIsSubmitting(true);

    try {
      const description = `Priority: ${formData.priority}\nCategory: ${formData.category}\nClub: ${formData.club}\n\nMessage:\n${formData.message}`;

      const payload = {
        type: 'Support',
        subject: formData.subject,
        description: description,
        clubId: formData.clubId,
      };

      const { data } = await api.post('/support', payload);

      const refId = formatTicketRef(data?._id);
      setTicketRef(refId);
      setFormData({
        club: '',
        clubId: '',
        category: 'Event Participation',
        priority: 'Standard',
        subject: '',
        message: ''
      });
      addToast('Inquiry sent successfully to club organizers!', 'success');
      fetchMyTickets();
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to send message', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReplySubmit = async (ticketId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return false;
    try {
      const { data } = await api.post(`/support/${ticketId}/reply`, { text: trimmed });
      setMyTickets(prev => prev.map(item => {
        if (item._id !== ticketId) return item;
        if (data && Array.isArray(data.messages)) {
          return { ...item, ...data, clubId: item.clubId || data.clubId };
        }
        return {
          ...item,
          messages: [
            ...(item.messages || []),
            { role: 'user', sender: 'You', text: trimmed, timestamp: new Date().toISOString() }
          ]
        };
      }));
      addToast('Follow-up sent to club organizer', 'success');
      return true;
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to send follow-up', 'error');
      return false;
    }
  };

  const copyToClipboard = async (text) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
      addToast('Ticket Reference copied to clipboard!', 'info');
    } catch {
      addToast('Could not copy automatically. Please copy ' + text, 'info');
    }
  };

  const tabs = [
    ['new', 'Submit New Inquiry', Send],
    ['inquiries', 'My Inquiries', Inbox, inquiries.length],
    ['feedback', 'Submitted Feedback', Star, feedbacks.length]
  ];

  function selectTab(value) {
    setActiveTab(value);
    if (value !== 'new') fetchMyTickets();
  }

  return (
    <div className="student-collection support-hub">
      <StudentPageHeader
        title={<>Club <em>Support</em> Hub</>}
        subtitle="Direct assistance, inquiries, and resolution center for all campus clubs and events."
      />
      <div className="support-tabs" role="group" aria-label="Support sections">
        {tabs.map(([id, label, Icon, count]) => (
          <button key={id} type="button" aria-pressed={activeTab === id} onClick={() => selectTab(id)}>
            <Icon size={17} aria-hidden="true" />{label}
            {count > 0 && <span>{count}</span>}
          </button>
        ))}
      </div>

      {activeTab === 'new' && (
        <div className="support-columns">
          <section className="collection-card">
            {ticketRef ? (
              <div className="support-success" role="status">
                <span className="collection-tag"><CheckCircle size={16} aria-hidden="true" />Success · Dispatched</span>
                <h2 className="collection-title">Inquiry Dispatched <em>Successfully</em></h2>
                <p className="collection-copy">Your message has been assigned to the club leadership team. You will be notified as soon as a coordinator replies.</p>
                <div className="support-reference">
                  <span className="collection-label">Ticket ID</span> <strong>{ticketRef}</strong>
                  <button type="button" title="Copy Reference" aria-label="Copy Reference" onClick={() => copyToClipboard(ticketRef)}>
                    {copiedRef ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
                  </button>
                </div>
                <div className="support-actions">
                  <button type="button" className="collection-button is-secondary" onClick={() => setTicketRef(null)}>
                    Submit Another Inquiry
                  </button>
                  <button type="button" className="collection-button" onClick={() => {
                    setTicketRef(null);
                    selectTab('inquiries');
                  }}>View My Inquiries <ArrowRight size={16} aria-hidden="true" /></button>
                </div>
              </div>
            ) : (
              <form className="support-form" onSubmit={handleSubmit}>
                <header>
                  <h2 className="collection-title">Inquiry <em>Information</em></h2>
                  <p className="collection-copy">Provide details so the designated club team can resolve your query promptly.</p>
                </header>
                <div className="support-pair">
                  <label>Target Organization / Club
                    <select className="collection-input" data-empty={!formData.clubId} required value={formData.clubId || ''}
                      onChange={e => {
                        const selectedText = e.target.options[e.target.selectedIndex].text;
                        setFormData({ ...formData, clubId: e.target.value, club: selectedText });
                      }}>
                      <option value="" disabled>Select club organizer...</option>
                      {clubs.map(club => <option key={club._id} value={club._id}>{club.name}</option>)}
                    </select>
                  </label>
                  <label>Inquiry Category
                    <select className="collection-input" required value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value })}>
                      {supportCategories.map(cat => <option key={cat}>{cat}</option>)}
                    </select>
                  </label>
                </div>
                <fieldset>
                  <legend>Priority Level</legend>
                  <div className="support-pair">
                    {[
                      ['Standard', 'Normal queries (~24h response)', Clock],
                      ['Urgent', 'Time-sensitive or payment blocked', Zap]
                    ].map(([priority, detail, Icon]) => (
                      <button type="button" key={priority} aria-pressed={formData.priority === priority}
                        onClick={() => setFormData({ ...formData, priority })}>
                        <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
                        <span>{priority}<small>{detail}</small></span>
                        {formData.priority === priority && <Check size={16} aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label>Subject Line
                  <input className="collection-input" type="text" placeholder="e.g. Payment not verified for Hackathon 2026"
                    value={formData.subject} required onChange={e => setFormData({ ...formData, subject: e.target.value })} />
                </label>
                <label>
                  <span>Detailed Message <small>Include specific dates or reference IDs</small></span>
                  <textarea className="collection-input" rows={5} required value={formData.message}
                    onChange={e => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Explain your inquiry in detail. Mention any specific event, transaction ID, or registration number to expedite assistance..." />
                </label>
                <footer className="collection-footer">
                  <span><ShieldCheck size={16} aria-hidden="true" />Confidential message delivered directly to club host</span>
                  <button type="submit" className="collection-button" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <LatticeLoader status="working" label="Sending" pattern="orbit" grid={3} shape="round"
                        cellSize={4} gap={2} fontSize={13} step={90} idleOpacity={0.15} showTimer={false} color="currentColor" />
                    ) : <>Send Inquiry <Send size={15} aria-hidden="true" /></>}
                  </button>
                </footer>
              </form>
            )}
          </section>

          <aside className="support-help">
            <section className="collection-card">
              <h2 className="collection-title">Quick <em>Answers</em> <span className="collection-label">FAQ</span></h2>
              {faqs.map((faq, index) => {
                const open = openFaqIndex === index;
                return (
                  <div className="support-answer" key={faq.q}>
                    <button type="button" aria-expanded={open} onClick={() => setOpenFaqIndex(open ? null : index)}>
                      {faq.q}<ChevronDown size={17} aria-hidden="true" />
                    </button>
                    {open && <p className="collection-copy">{faq.a}</p>}
                  </div>
                );
              })}
            </section>
            <section className="collection-card support-tip">
              <h3 className="collection-title"><Sparkles size={17} aria-hidden="true" />Pro-Tip for <em>Fast Resolution</em></h3>
              <p className="collection-copy">
                For payment issues, always include the transaction UTR number or upload proof. For recruitment inquiries, ensure your registered student email matches your submission.
              </p>
            </section>
          </aside>
        </div>
      )}

      {activeTab === 'inquiries' && (
        <section>
          <div className="support-toolbar">
            <div>
              <h2 className="collection-title">My Support <em>Inquiries</em></h2>
              <p className="collection-copy">Showing all questions and requests you have asked club organizers.</p>
            </div>
            <div className="support-actions">
              {[
                ['all', 'All', inquiries.length],
                ['open', 'Open', inquiries.filter(i => i.status !== 'Resolved').length],
                ['resolved', 'Resolved', inquiries.filter(i => i.status === 'Resolved').length]
              ].map(([key, label, count]) => (
                <button type="button" key={key} className="collection-button" aria-pressed={inquiryFilter === key}
                  onClick={() => setInquiryFilter(key)}>{label} ({count})</button>
              ))}
              <Refresh onClick={fetchMyTickets} />
            </div>
          </div>
          <Collection loading={loadingTickets} label="Loading inquiries" empty={
            <>
              <Inbox size={24} aria-hidden="true" />
              <h3>{inquiryFilter === 'all' ? 'No Inquiries Submitted Yet' : `No ${inquiryFilter} inquiries found`}</h3>
              <p>{inquiryFilter === 'all'
                ? "You haven't submitted any questions or requests. If you need help with an event or club, submit an inquiry."
                : `You do not have any inquiries currently marked as ${inquiryFilter}.`}</p>
              {inquiryFilter === 'all' && (
                <button type="button" className="collection-button" onClick={() => selectTab('new')}>Create New Inquiry</button>
              )}
            </>
          }>
            {filteredInquiries.map(ticket => {
              const parsed = parseInquiry(ticket.description);
              const replyCount = ticket.messages?.length || 0;
              return (
                <article key={ticket._id} className="collection-card support-inquiry">
                  <div className="collection-content">
                    <TicketMeta ticket={ticket} />
                    <div className="collection-meta">
                      <span><Building2 size={15} aria-hidden="true" />{clubName(ticket, parsed.club || 'General Support')}</span>
                      {parsed.category && <span className="collection-tag">{parsed.category}</span>}
                      {parsed.priority === 'Urgent' && (
                        <span className="collection-tag support-priority" data-priority="Urgent">
                          <Zap size={12} aria-hidden="true" />Urgent
                        </span>
                      )}
                    </div>
                    <h3 className="collection-title">{ticket.subject}</h3>
                    <p className="collection-copy">{parsed.body}</p>
                    <footer className="collection-footer">
                      {replyCount ? (
                        <span><MessageSquare size={14} aria-hidden="true" />{replyCount} {replyCount === 1 ? 'Reply' : 'Replies'}</span>
                      ) : (
                        <span><Clock size={14} aria-hidden="true" />Awaiting Review</span>
                      )}
                      <button type="button" className="support-open" onClick={() => setSelectedTicketId(ticket._id)}>
                        View Thread <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    </footer>
                  </div>
                </article>
              );
            })}
          </Collection>
        </section>
      )}

      {activeTab === 'feedback' && (
        <section>
          <div className="support-toolbar">
            <div>
              <h2 className="collection-title">Submitted Event <em>Feedback &amp; Ratings</em></h2>
              <p className="collection-copy">Archive of reviews, star ratings, and feedback you have submitted for events.</p>
            </div>
            <div className="support-actions">
              <Link to="/student/feedback" className="collection-button">Rate More Events <ArrowRight size={16} aria-hidden="true" /></Link>
              <Refresh onClick={fetchMyTickets} />
            </div>
          </div>
          <Collection loading={loadingTickets} label="Loading submitted feedback" empty={
            <>
              <Star size={24} aria-hidden="true" />
              <h3>No Event Feedback Submitted Yet</h3>
              <p>When you attend campus events and submit ratings, your verified reviews will be archived here.</p>
              <Link to="/student/feedback" className="collection-button">Go to Event Feedback <ArrowRight size={16} aria-hidden="true" /></Link>
            </>
          }>
            {feedbacks.map(ticket => <FeedbackRecord key={ticket._id} ticket={ticket} />)}
          </Collection>
        </section>
      )}

      {selectedTicket && (
        <InquiryDetails
          ticket={selectedTicket}
          onClose={() => setSelectedTicketId(null)}
          onReply={handleReplySubmit}
        />
      )}
    </div>
  );
}

function clubName(ticket, fallback) {
  return ticket.clubId?.name || (typeof ticket.clubId === 'string' ? ticket.clubId : fallback);
}

function Refresh({ onClick }) {
  return (
    <button type="button" className="collection-button is-secondary" onClick={onClick}>
      <RefreshCw size={15} aria-hidden="true" /> Refresh
    </button>
  );
}

function TicketMeta({ ticket }) {
  const resolved = ticket.status === 'Resolved';
  const date = new Date(ticket.createdAt);
  const formattedDate = Number.isFinite(date.getTime())
    ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';
  return (
    <div className="support-meta">
      <strong>{formatTicketRef(ticket._id)}</strong>
      <span>{formattedDate}</span>
      <span className="collection-tag" data-status={ticket.status}>
        {resolved ? <CheckCircle size={13} aria-hidden="true" /> : <Clock size={13} aria-hidden="true" />}{ticket.status}
      </span>
    </div>
  );
}

function FeedbackRecord({ ticket }) {
  const date = new Date(ticket.createdAt);
  const dateStr = Number.isFinite(date.getTime())
    ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';
  const ratingMatch = ticket.description?.match(/Rating:\s*(\d+)/i);
  const rating = ratingMatch ? parseInt(ratingMatch[1], 10) : 5;
  const textMatch = ticket.description?.match(/Feedback:\s*([\s\S]*)$/i);
  const reviewComment = textMatch ? textMatch[1].trim() : ticket.description;
  const eventTitle = ticket.eventId?.title || ticket.subject?.replace(/^Feedback for\s*/i, '') || 'Campus Event';

  return (
    <article className="collection-card">
      <div className="collection-content">
        <div className="support-meta">
          <span>{dateStr}</span>
          <span className="collection-tag"><CheckCircle size={13} aria-hidden="true" />Delivered</span>
        </div>
        <h3 className="collection-title">{eventTitle}</h3>
        <div className="collection-meta"><span><Building2 size={15} aria-hidden="true" />{clubName(ticket, 'Campus Club')}</span></div>
        <div className="support-stars">
          {[1, 2, 3, 4, 5].map(star => (
            <Star key={star} size={18} fill={star <= rating ? 'currentColor' : 'none'} aria-hidden="true" />
          ))}
          <span>{rating} / 5</span>
        </div>
        <blockquote className="collection-copy">“{reviewComment}”</blockquote>
        <footer className="collection-footer">
          <span>Ref {formatTicketRef(ticket._id)}</span>
          <span>Verified Feedback</span>
        </footer>
      </div>
    </article>
  );
}

function InquiryDetails({ ticket, onClose, onReply }) {
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const parsed = parseInquiry(ticket.description);
  const isResolved = ticket.status === 'Resolved';

  const submitReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || sendingReply) return;
    setSendingReply(true);
    const ok = await onReply(ticket._id, replyText);
    if (ok) setReplyText('');
    setSendingReply(false);
  };

  return (
    <div className="support-thread">
      <HostModal isOpen title={ticket.subject} onClose={onClose}
        footer={<button type="button" className="collection-button" onClick={onClose}>Close Details</button>}>
        <TicketMeta ticket={ticket} />
        <div className="collection-meta">
          <span><Building2 size={16} aria-hidden="true" />Assigned Club <strong>{clubName(ticket, parsed.club || 'General Campus Support')}</strong></span>
          {parsed.category && <span className="collection-tag">{parsed.category}</span>}
          {parsed.priority === 'Urgent' && (
            <span className="collection-tag support-priority" data-priority="Urgent">
              <Zap size={12} aria-hidden="true" />Urgent
            </span>
          )}
        </div>
        <h3>Your Inquiry Message</h3>
        <p className="support-message">{parsed.body}</p>
        <h3>Host Communication &amp; Responses ({ticket.messages?.length || 0})</h3>
        {ticket.messages?.length ? ticket.messages.map((msg, i) => (
          <div className="support-message" data-sender={msg.role} key={msg._id || i}>
            <div className="support-meta">
              <strong>{msg.sender || (msg.role === 'host' ? 'Club Organizer' : 'You')}</strong>
              <span>{new Date(msg.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
            </div>
            <p>{msg.text}</p>
          </div>
        )) : <p className="collection-copy">No responses yet. Club organizers typically review inquiries within 24 hours.</p>}

        {isResolved ? (
          <p className="support-resolved-note">
            <CheckCircle size={15} aria-hidden="true" />This inquiry has been marked as resolved.
          </p>
        ) : (
          <form className="support-reply" onSubmit={submitReply}>
            <label htmlFor="support-followup-input" className="collection-label">Send a follow-up message</label>
            <div className="support-reply__row">
              <input
                id="support-followup-input"
                type="text"
                className="collection-input"
                placeholder="Add details or respond to the organizer..."
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                disabled={sendingReply}
              />
              <button type="submit" className="collection-button" disabled={sendingReply || !replyText.trim()}>
                {sendingReply ? 'Sending...' : <>Reply <Send size={14} aria-hidden="true" /></>}
              </button>
            </div>
          </form>
        )}
      </HostModal>
    </div>
  );
}

export default StudentSupport;
