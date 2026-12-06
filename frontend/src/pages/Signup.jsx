import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, User, Shield, ArrowRight } from 'lucide-react';
import LatticeLoader from '../components/LatticeLoader';

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Student');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const { signup } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const result = await signup(name, email, password, role);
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
          <h1 style={styles.title}>Create an <em>Account</em></h1>
          <p style={styles.subtitle}>Join Clubora to manage or discover campus clubs</p>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.roleGroup}>
            <button
              type="button"
              style={role === 'Student' ? styles.roleBtnActive : styles.roleBtn}
              onClick={() => setRole('Student')}
            >
              <User size={18} /> Student
            </button>
            <button
              type="button"
              style={role === 'Host' ? styles.roleBtnActive : styles.roleBtn}
              onClick={() => setRole('Host')}
            >
              <Shield size={18} /> Host
            </button>
          </div>

          <div style={styles.inputGroup}>
            <User style={styles.icon} size={20} />
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={styles.input}
              required
            />
          </div>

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
              placeholder="Create Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
              required
              minLength={6}
            />
          </div>

          <button type="submit" className="auth-primary-btn" style={styles.button} disabled={isLoading}>
            {isLoading ? (
              <LatticeLoader status="working" label="Creating account" pattern="orbit" grid={3} shape="round" cellSize={5} gap={2} fontSize={14} step={90} idleOpacity={0.15} showTimer={false} color="currentColor" />
            ) : (
              <span>Sign Up</span>
            )}
            {!isLoading && <ArrowRight size={18} />}
          </button>
        </form>

        <p style={styles.footerText}>
          Already have an account?{' '}
          <Link to="/login" style={styles.link}>Sign in here</Link>
        </p>
      </div>
      <style>{`
        .auth-primary-btn:hover:not(:disabled) {
          background: var(--gold) !important;
          color: var(--bg) !important;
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
    maxWidth: '460px',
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
    fontSize: '36px',
    fontWeight: '500',
    lineHeight: 1.1,
    letterSpacing: '-0.01em',
    color: 'var(--heading)',
    marginBottom: '8px',
  },
  subtitle: {
    fontFamily: 'var(--font-body)',
    color: 'var(--text)',
    fontSize: '16px',
    lineHeight: 1.7,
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
  roleGroup: {
    display: 'flex',
    gap: '12px',
    marginBottom: '8px',
  },
  roleBtn: {
    flex: 1,
    padding: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    background: 'var(--bg)',
    border: '1px solid var(--line)',
    color: 'var(--text)',
    borderRadius: 'var(--radius-md)',
    cursor: 'pointer',
    fontFamily: 'var(--font-label)',
    fontSize: '12px',
    fontWeight: '300',
    textTransform: 'uppercase',
    letterSpacing: '0.25em',
    transition: 'var(--transition-fast)',
  },
  roleBtnActive: {
    flex: 1,
    padding: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    background: 'var(--surface-2)',
    border: '1px solid var(--gold)',
    color: 'var(--gold)',
    borderRadius: 'var(--radius-md)',
    cursor: 'pointer',
    fontFamily: 'var(--font-label)',
    fontSize: '12px',
    fontWeight: '300',
    textTransform: 'uppercase',
    letterSpacing: '0.25em',
    boxShadow: 'none',
    transition: 'var(--transition-fast)',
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
    padding: '14px 16px 14px 48px',
    color: 'var(--heading)',
    fontFamily: 'var(--font-body)',
    fontSize: '16px',
    lineHeight: 1.7,
    outline: 'none',
    transition: 'var(--transition-base)',
  },
  button: {
    background: 'transparent',
    color: 'var(--gold)',
    border: '1px solid var(--gold)',
    borderRadius: 'var(--radius-md)',
    padding: '16px',
    fontFamily: 'var(--font-label)',
    fontSize: '12px',
    fontWeight: '300',
    textTransform: 'uppercase',
    letterSpacing: '0.25em',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    marginTop: '8px',
    boxShadow: 'none',
    transition: 'background-color 500ms ease, color 500ms ease, border-color 500ms ease',
  },
  footerText: {
    textAlign: 'center',
    marginTop: '32px',
    color: 'var(--muted)',
    fontFamily: 'var(--font-body)',
    fontSize: '16px',
    lineHeight: 1.7,
  },
  link: {
    color: 'var(--gold)',
    textDecoration: 'none',
    fontWeight: '500',
  }
};
