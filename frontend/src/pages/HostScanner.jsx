import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CheckCircle2, AlertTriangle, XCircle, Volume2, VolumeX, User, Calendar, RefreshCw } from 'lucide-react';
import HostPageHeader from '../components/HostPageHeader';
import LatticeLoader from '../components/LatticeLoader';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

export default function HostScanner() {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [recentCheckIns, setRecentCheckIns] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const scannerRef = useRef(null);
  const { addToast } = useToast();

  // Web Audio API Synthesizer for confirmation sounds
  const playSound = (type) => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'success') {
        // High, pleasant two-tone chime
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
        osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15); // A5
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.35);
      } else if (type === 'warning') {
        // Double tone warning (already checked in)
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, audioCtx.currentTime);
        osc.frequency.setValueAtTime(280, audioCtx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.35);
      } else {
        // Low buzz for error
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.25);
      }
    } catch (e) {
      console.warn('Audio feedback failed:', e);
    }
  };

  useEffect(() => {
    fetchHostEvents();
    return () => {
      stopScanner();
    };
  }, []);

  const fetchHostEvents = async () => {
    try {
      const { data: club } = await api.get('/clubs/my-club');
      if (club?._id) {
        const { data: evts } = await api.get(`/events?clubId=${club._id}`);
        setEvents(evts);
        if (evts.length > 0) {
          setSelectedEventId(evts[0]._id);
        }
      }
    } catch (err) {
      addToast('Failed to load events for scanner', 'error');
    }
  };

  const startScanner = async () => {
    if (!selectedEventId) {
      addToast('Please select an event first', 'error');
      return;
    }

    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode('qr-reader');
      }

      const config = { fps: 10, qrbox: { width: 250, height: 250 } };
      await scannerRef.current.start(
        { facingMode: 'environment' },
        config,
        onScanSuccess
      );
      setScanning(true);
    } catch (err) {
      addToast('Could not access camera. Please check camera permissions.', 'error');
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
      } catch (err) {
        console.error('Error stopping scanner', err);
      }
    }
    setScanning(false);
  };

  const onScanSuccess = async (decodedText) => {
    if (isProcessing) return;
    setIsProcessing(true);

    let token = decodedText.trim();
    // Support parsing if token was encoded as JSON
    try {
      const parsed = JSON.parse(token);
      if (parsed.qrToken) token = parsed.qrToken;
    } catch (e) {
      // It's a plain string token
    }

    try {
      const { data } = await api.post(`/events/${selectedEventId}/check-in`, { qrToken: token });
      playSound('success');
      setScanResult({
        status: 'success',
        message: data.message || 'Check-in Confirmed!',
        student: data.student,
        time: data.checkInTime || new Date().toISOString()
      });
      setRecentCheckIns(prev => [
        {
          id: Date.now(),
          student: data.student,
          time: new Date(data.checkInTime || Date.now()).toLocaleTimeString(),
          status: 'Confirmed'
        },
        ...prev.slice(0, 9)
      ]);
      addToast(`Checked in: ${data.student?.name || 'Student'}`, 'success');
    } catch (err) {
      const errData = err.response?.data?.error;
      if (errData?.code === 'ALREADY_CHECKED_IN') {
        playSound('warning');
        setScanResult({
          status: 'warning',
          message: errData.message || 'Already checked in!',
          student: err.response?.data?.student,
          time: err.response?.data?.checkInTime
        });
        addToast(errData.message || 'Already checked in', 'warning');
      } else {
        playSound('error');
        setScanResult({
          status: 'error',
          message: errData?.message || 'Invalid ticket or registration not found.',
        });
        addToast(errData?.message || 'Check-in failed: Invalid ticket', 'error');
      }
    } finally {
      setTimeout(() => {
        setIsProcessing(false);
      }, 1500); // 1.5s debounce between scans
    }
  };

  const selectedEvent = events.find(e => e._id === selectedEventId);

  return (
    <div className="host-scanner" style={{ maxWidth: '1100px', margin: '0 auto', paddingBottom: '40px' }}>
      <HostPageHeader
        title={<>Event Gate Check-in &amp; QR <em>Scanner</em></>}
        subtitle="Scan participant QR tickets to verify access and record attendance in real-time."
        action={
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="host-topbar__icon-btn"
            style={{ width: 'auto', padding: '8px 14px', gap: '8px', display: 'inline-flex' }}
            title={soundEnabled ? 'Mute sound' : 'Enable sound'}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            <span style={{ fontSize: '13px' }}>{soundEnabled ? 'Sound On' : 'Muted'}</span>
          </button>
        }
      />

      {/* Event Selection Bar */}
      <div className="card-1" style={{ marginBottom: '24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', flex: '1 1 auto', minWidth: 0 }}>
          <Calendar size={20} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <span style={{ fontWeight: 600, fontSize: '14px', color: 'var(--ink)' }}>Active Event:</span>
          <select
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setScanResult(null);
            }}
            className="host-tickets__filter"
            style={{ minWidth: 'min(100%, 220px)', flex: '1 1 200px' }}
          >
            {events.map(evt => (
              <option key={evt._id} value={evt._id}>
                {evt.title} ({new Date(evt.dateTime).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>

        <div>
          {!scanning ? (
            <button
              onClick={startScanner}
              disabled={!selectedEventId}
              className="host-modal__btn host-modal__btn--primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px' }}
            >
              <Camera size={18} />
              Start Camera Scanner
            </button>
          ) : (
            <button
              onClick={stopScanner}
              className="host-modal__btn host-modal__btn--secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px' }}
            >
              <XCircle size={18} />
              Stop Scanner
            </button>
          )}
        </div>
      </div>

      <div className="host-scanner__grid">
        {/* Scanner Container */}
        <div className="card-1" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div
            id="qr-reader"
            className="card-2"
            style={{
              width: '100%',
              maxWidth: '440px',
              minHeight: '260px',
              overflow: 'hidden',
              padding: 0
            }}
          />

          {!scanning && (
            <p style={{ marginTop: '16px', fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center' }}>
              Click <strong>Start Camera Scanner</strong> above to begin scanning participant tickets.
            </p>
          )}

          {scanning && isProcessing && (
            <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <LatticeLoader
                status="working"
                label="Verifying Ticket"
                pattern="orbit"
                grid={3}
                shape="round"
                cellSize={6}
                gap={2}
                fontSize={14}
                step={90}
                idleOpacity={0.15}
                showTimer
                color="var(--text)"
              />
            </div>
          )}
        </div>

        {/* Scan Result Feedback Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {scanResult ? (
            <div
              className="card-1"
              style={{
                borderColor: 'var(--border-strong)',
                animation: 'fadeInUp 0.3s ease both',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                {scanResult.status === 'success' && <CheckCircle2 size={32} style={{ color: 'var(--ink)', flexShrink: 0 }} />}
                {scanResult.status === 'warning' && <AlertTriangle size={32} style={{ color: 'var(--ink)', flexShrink: 0 }} />}
                {scanResult.status === 'error' && <XCircle size={32} style={{ color: 'var(--ink)', flexShrink: 0 }} />}
                <div>
                  <span className="rc-status-pill" style={{ marginBottom: '6px' }}>
                    {scanResult.status === 'success' ? 'Success: Confirmed' : scanResult.status === 'warning' ? 'Warning: Notice' : 'Error: Failed'}
                  </span>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--ink)' }}>
                    {scanResult.message}
                  </h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {new Date(scanResult.time || Date.now()).toLocaleTimeString()}
                  </span>
                </div>
              </div>

              {scanResult.student && (
                <div className="card-2" style={{ marginTop: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div className="card-3" style={{ width: '48px', height: '48px', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '18px', padding: 0, flexShrink: 0 }}>
                      {scanResult.student.name ? scanResult.student.name[0].toUpperCase() : 'S'}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--ink)' }}>
                        {scanResult.student.name}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                        {scanResult.student.email}
                      </div>
                      {scanResult.student.contactNumber && (
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Contact: {scanResult.student.contactNumber}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="card-1" style={{ borderStyle: 'dashed', borderColor: 'var(--border-strong)', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Camera size={36} strokeWidth={1.5} style={{ margin: '0 auto 12px', color: 'var(--text-muted)' }} />
              <h4 style={{ margin: '0 0 6px', color: 'var(--ink)' }}>Awaiting Scan</h4>
              <p style={{ margin: 0, fontSize: '14px' }}>Point camera at a participant's QR code to verify ticket entry.</p>
            </div>
          )}

          {/* Session Attendance Stream */}
          <div className="card-1">
            <h4 style={{ margin: '0 0 16px', fontSize: '15px', fontWeight: 600, color: 'var(--ink)' }}>
              Recent Check-ins ({recentCheckIns.length})
            </h4>
            {recentCheckIns.length === 0 ? (
              <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0 }}>No check-ins recorded in this session yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {recentCheckIns.map(item => (
                  <div key={item.id} className="card-3" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                    <span style={{ fontWeight: 600, color: 'var(--ink)' }}>{item.student?.name || 'Student'}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{item.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
