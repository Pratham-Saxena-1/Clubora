import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CheckCircle2, AlertTriangle, XCircle, Volume2, VolumeX, ScanLine, Calendar } from 'lucide-react';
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
    <div className="host-workspace host-scanner">
      <HostPageHeader
        title={<>QR <em>Scanner</em></>}
        subtitle="Verify tickets and record attendance at the door."
        action={
          <button className="host-modal__btn host-modal__btn--secondary"
            onClick={() => setSoundEnabled(!soundEnabled)} aria-pressed={soundEnabled}
            title={soundEnabled ? 'Mute sound' : 'Enable sound'}>
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>
        }
      />

      <div className="checkin-layout">
        <section className="workspace-panel">
          <label className="workspace-inline workspace-label" htmlFor="scan-event">
            <Calendar size={16} /> Active event
          </label>
          <div className="checkin-options">
            <select id="scan-event" className="host-tickets__filter" value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setScanResult(null);
              }}>
              {events.map(evt => (
                <option key={evt._id} value={evt._id}>
                  {evt.title} ({new Date(evt.dateTime).toLocaleDateString()})
                </option>
              ))}
            </select>
            {!scanning ? (
              <button onClick={startScanner} disabled={!selectedEventId} className="host-modal__btn host-modal__btn--primary">
                <Camera size={18} /> Start Camera Scanner
              </button>
            ) : (
              <button onClick={stopScanner} className="host-modal__btn host-modal__btn--secondary">
                <XCircle size={18} /> Stop Scanner
              </button>
            )}
          </div>
          <div className="checkin-viewfinder">
            <div id="qr-reader" />
            {!scanning && (
              <div className="checkin-idle">
                <ScanLine size={68} strokeWidth={1} />
                <p>{selectedEvent ? 'Start the camera to scan tickets.' : 'Select an event to begin scanning.'}</p>
              </div>
            )}
          </div>
          {scanning && isProcessing && (
            <div className="checkin-progress">
              <LatticeLoader status="working" label="Verifying Ticket" pattern="orbit" grid={3}
                shape="round" cellSize={6} gap={2} fontSize={14} step={90} idleOpacity={0.15}
                showTimer color="var(--text)" />
            </div>
          )}
        </section>

        <aside className="checkin-summary">
          <section className="workspace-panel checkin-result" aria-live="polite">
            {scanResult ? (
              <>
                <div className="workspace-inline">
                  {scanResult.status === 'success' && <CheckCircle2 size={26} />}
                  {scanResult.status === 'warning' && <AlertTriangle size={26} />}
                  {scanResult.status === 'error' && <XCircle size={26} />}
                  <strong>{scanResult.status === 'success' ? 'Success: Confirmed' : scanResult.status === 'warning' ? 'Warning: Notice' : 'Error: Failed'}</strong>
                  <small>{new Date(scanResult.time || Date.now()).toLocaleTimeString()}</small>
                </div>
                <h2 className="workspace-title">{scanResult.message}</h2>
                {scanResult.student && (
                  <div className="workspace-person">
                    <span aria-hidden="true">{scanResult.student.name?.[0]?.toUpperCase() || 'S'}</span>
                    <div>
                      <strong>{scanResult.student.name}</strong>
                      <p>{scanResult.student.email}</p>
                      {scanResult.student.contactNumber && <p>Contact: {scanResult.student.contactNumber}</p>}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <span className="workspace-label">Ticket verification</span>
                <h2 className="workspace-title">Awaiting <em>scan</em></h2>
                <p>Point the camera at a participant’s QR code to verify entry.</p>
              </>
            )}
          </section>

          <section className="workspace-panel">
            <div className="workspace-heading">
              <h2>Recent <em>check-ins</em></h2>
              <span className="workspace-pill">{recentCheckIns.length}</span>
            </div>
            {recentCheckIns.length === 0 ? (
              <p>No check-ins recorded in this session yet.</p>
            ) : recentCheckIns.map(item => (
              <div key={item.id} className="checkin-entry">
                <strong>{item.student?.name || 'Student'}</strong>
                <small>{item.time}</small>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
