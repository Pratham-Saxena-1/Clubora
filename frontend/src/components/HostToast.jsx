import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

function HostToast({ message, type = 'info', exiting, onDismiss }) {
  const icons = {
    success: <CheckCircle size={20} strokeWidth={2} />,
    error: <AlertCircle size={20} strokeWidth={2} />,
    info: <Info size={20} strokeWidth={2} />
  };

  const labels = {
    success: 'Success',
    error: 'Error',
    info: 'Notice'
  };

  return (
    <div className={`host-toast host-toast--${type} ${exiting ? 'host-toast--exiting' : ''}`} role="status">
      <div className="host-toast__icon" aria-hidden="true">
        {icons[type] || icons.info}
      </div>
      <div className="host-toast__content">
        <span className="host-toast__type-label">{labels[type] || labels.info}</span>
        <p className="host-toast__message">{message}</p>
      </div>
      <button className="host-toast__dismiss" onClick={onDismiss} aria-label="Dismiss">
        <X size={16} strokeWidth={2} />
      </button>
    </div>
  );
}

export default HostToast;
