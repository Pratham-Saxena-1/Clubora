import { useState, useEffect } from 'react';
import { Star, Send, MapPin, CheckCircle } from 'lucide-react';
import { Collection, DateStamp } from '../components/StudentCollection';
import StudentPageHeader from '../components/StudentPageHeader';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

function StudentFeedback() {
  const [events, setEvents] = useState([]);
  const [feedbacks, setFeedbacks] = useState({});
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    fetchPastEvents();
  }, []);

  const fetchPastEvents = async () => {
    try {
      const [{ data: regs }, { data: tickets }] = await Promise.all([
        api.get('/events/registrations/student/me'),
        api.get('/support/me')
      ]);
      // Assume all registered events are open for feedback for simplicity
      setEvents(regs.map(reg => reg.eventId).filter(Boolean));

      const submittedFeedbacks = {};
      tickets.forEach(ticket => {
        if (ticket.type === 'Feedback' && ticket.eventId) {
          submittedFeedbacks[ticket.eventId] = { submitted: true, text: ticket.description };
        }
      });
      setFeedbacks(submittedFeedbacks);
    } catch (err) {
      addToast('Failed to load your past events', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRating = (eventId, rating) => {
    setFeedbacks(prev => ({
      ...prev,
      [eventId]: { ...prev[eventId], rating }
    }));
  };

  const handleTextChange = (eventId, text) => {
    setFeedbacks(prev => ({
      ...prev,
      [eventId]: { ...prev[eventId], text }
    }));
  };

  const handleSubmit = async (event) => {
    const fb = feedbacks[event._id];
    if (!fb || !fb.rating) {
      addToast('Please provide a rating before submitting.', 'error');
      return;
    }

    try {
      const description = `Event: ${event.title}\nRating: ${fb.rating} Stars\nFeedback: ${fb.text || 'No text provided'}`;

      await api.post('/support', {
        type: 'Feedback',
        subject: `Feedback for ${event.title}`,
        description: description,
        eventId: event._id,
        clubId: event.clubId?._id || event.clubId
      });

      setFeedbacks(prev => ({
        ...prev,
        [event._id]: { ...prev[event._id], submitted: true }
      }));
      addToast('Feedback submitted successfully!', 'success');
    } catch (err) {
      addToast('Failed to submit feedback', 'error');
    }
  };

  return (
    <div className="student-collection">
      <StudentPageHeader
        title={<>Event <em>Feedback</em></>}
        subtitle="Rate and review the events you have attended to help organizers improve."
      />
      <Collection loading={loading} label="Loading feedback" empty="You haven't registered for any events yet."
        className="feedback-grid">
        {events.map(event => {
          const isSubmitted = feedbacks[event._id]?.submitted;
          const currentRating = feedbacks[event._id]?.rating || 0;
          return (
            <article key={event._id} className="collection-card">
              <div className="collection-content">
                <div className="feedback-heading">
                  <DateStamp value={event.dateTime} />
                  <div>
                    <h2>{event.title}</h2>
                    {event.location && <div className="collection-meta"><span><MapPin size={14} />{event.location}</span></div>}
                  </div>
                </div>
                {isSubmitted ? (
                  <div className="feedback-sent" role="status">
                    <CheckCircle size={26} strokeWidth={1.5} />
                    <h3>Feedback submitted</h3>
                    <p>Thank you for helping us improve campus events.</p>
                  </div>
                ) : (
                  <>
                    <div className="feedback-rating" role="group" aria-label={`Rating for ${event.title}`}>
                      <span className="collection-label">Rating</span>
                      <div>
                        {[1, 2, 3, 4, 5].map(star => (
                          <button key={star} type="button" aria-label={`${star} out of 5`}
                            aria-pressed={currentRating === star} onClick={() => handleRating(event._id, star)}>
                            <Star size={23} strokeWidth={1.45} fill={star <= currentRating ? 'currentColor' : 'none'} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea className="collection-input" aria-label={`Feedback for ${event.title}`}
                      placeholder="Write your detailed feedback here..." rows={4}
                      value={feedbacks[event._id]?.text || ''}
                      onChange={e => handleTextChange(event._id, e.target.value)} />
                    <button type="button" className="collection-button" onClick={() => handleSubmit(event)}>
                      Submit Feedback <Send size={15} />
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </Collection>
    </div>
  );
}

export default StudentFeedback;
