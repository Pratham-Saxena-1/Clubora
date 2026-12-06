import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import LatticeLoader from '../components/LatticeLoader';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const result = await login(email, password);
    setIsLoading(false);

    if (result.success) {
      if (result.role === 'Host') {
        navigate('/host/dashboard');
      } else {
        navigate('/student/dashboard');
      }
    } else {
      setError(result.message);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.glow1} />
      <div style={styles.glow2} />

      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.logo}>
            <div style={styles.logoIcon}>C</div>
            <span style={styles.logoText}>CLUBORA</span>
          </div>
          <h1 style={styles.title}>Welcome <em>back</em></h1>
          <p style={styles.subtitle}>Sign in to your account to continue</p>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <Mail style={styles.icon} size={20} />
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              required
            />
          </div>

          <div style={styles.inputGroup}>
            <Lock style={styles.icon} size={20} />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
              required
            />
          </div>

          <button type="submit" className="auth-primary-btn" style={styles.button} disabled={isLoading}>
            {isLoading ? (
              <LatticeLoader status="working" label="Signing in" pattern="orbit" grid={3} shape="round" cellSize={5} gap={2} fontSize={14} step={90} idleOpacity={0.15} showTimer={false} color="currentColor" />
            ) : (
              <span>Sign In</span>
            )}
            {!isLoading && <ArrowRight size={18} />}
          </button>
        </form>

        <p style={styles.footerText}>
          Don't have an account?{' '}
          <Link to="/signup" style={styles.link}>Sign up here</Link>
        </p>
      </div>
      <style>{`
        .auth-primary-btn {
          position: relative;
          overflow: hidden;
        }
        .auth-primary-btn::before {
          content: '';
          position: absolute;
          top: 0;
          left: -120%;
          width: 60%;
          height: 100%;
          background: var(--btn-shimmer);
          transform: skewX(-22deg);
          transition: left 620ms cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        .auth-primary-btn:hover:not(:disabled)::before {
          left: 140%;
        }
        .auth-primary-btn:hover:not(:disabled) {
          background: var(--gold) !important;
          color: var(--bg) !important;
          transform: translateY(-2px);
          box-shadow: var(--btn-glow) !important;
        }
        .auth-primary-btn:hover:not(:disabled) svg {
          transform: translateX(3px);
        }
        .auth-primary-btn svg {
          transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .auth-primary-btn:active:not(:disabled) {
          transform: translateY(0) scale(0.97) !important;
        }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--surface-gradient)',
    fontFamily: 'var(--font-body)',
    position: 'relative',
    overflow: 'hidden',
    padding: '16px',
  },
  glow1: {
    display: 'none',
  },
  glow2: {
    display: 'none',
  },
  card: {
    width: '100%',
    maxWidth: '440px',
    background: 'var(--surface)',
    backdropFilter: 'blur(12px)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius-xl)',
    padding: 'clamp(24px, 5vw, 48px)',
    zIndex: 1,
    boxShadow: 'none',
  },
  header: {
    textAlign: 'center',
    marginBottom: '32px',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    marginBottom: '24px',
  },
  logoIcon: {
    width: '40px',
    height: '40px',
    background: 'var(--surface)',
    color: 'var(--gold)',
    border: '1px solid var(--gold)',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'var(--font-heading)',
    fontSize: '22px',
    fontWeight: '600',
    boxShadow: 'none',
  },
  logoText: {
    fontFamily: 'var(--font-label)',
    fontSize: '14px',
    fontWeight: '400',
    textTransform: 'uppercase',
    letterSpacing: '0.25em',
    color: 'var(--heading)',
  },
  title: {
    fontFamily: 'var(--font-heading)',
    fontSize: '28px',
    fontWeight: '600',
    lineHeight: 1.15,
    letterSpacing: '-0.025em',
    color: 'var(--heading)',
    marginBottom: '6px',
  },
  subtitle: {
    fontFamily: 'var(--font-body)',
    color: 'var(--text)',
    fontSize: '13.5px',
    lineHeight: 1.55,
    fontWeight: '400',
  },
  error: {
    background: 'var(--danger-soft)',
    color: 'var(--danger)',
    padding: '12px',
    borderRadius: 'var(--radius-md)',
    marginBottom: '24px',
    fontSize: '14px',
    textAlign: 'center',
    border: '1px solid var(--danger)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  inputGroup: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  icon: {
    position: 'absolute',
    left: '16px',
    color: 'var(--muted)',
  },
  input: {
    width: '100%',
    background: 'var(--bg)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius-md)',
    padding: '12px 16px 12px 46px',
    color: 'var(--heading)',
    fontFamily: 'var(--font-body)',
    fontSize: '13.5px',
    lineHeight: 1.55,
    outline: 'none',
    transition: 'var(--transition-base)',
  },
  button: {
    background: 'var(--btn-primary-bg)',
    color: 'var(--gold)',
    border: '1px solid var(--gold)',
    borderRadius: 'var(--radius-md)',
    padding: '13px',
    fontFamily: 'var(--font-label)',
    fontSize: '11px',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    marginTop: '8px',
    boxShadow: 'var(--btn-inset)',
    transition: 'all 280ms cubic-bezier(0.22, 1, 0.36, 1)',
  },
  footerText: {
    textAlign: 'center',
    marginTop: '28px',
    color: 'var(--muted)',
    fontFamily: 'var(--font-body)',
    fontSize: '13px',
    lineHeight: 1.55,
  },
  link: {
    color: 'var(--gold)',
    textDecoration: 'none',
    fontWeight: '500',
  }
};
