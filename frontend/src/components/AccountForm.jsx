import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import LatticeLoader from './LatticeLoader';
import './AccountForm.css';

export default function AccountForm({ creating = false, authenticate, children }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const roleSuffix = roleParam ? `?role=${encodeURIComponent(roleParam)}` : '';
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setPending(true);
    const result = await authenticate(fields);
    setPending(false);
    if (result.success) {
      navigate(result.role === 'Host' ? '/host/dashboard' : '/student/dashboard');
    } else {
      setError(result.message);
    }
  }

  return (
    <main className="account ink-landscape">
      <Link to="/" className="account__home"><ArrowLeft size={16} /> Back to home</Link>
      <div className="account__content">
        <header>
          <h1>{creating ? <>Create your <em>account.</em></> : <>Welcome <em>back.</em></>}</h1>
          <p>
            {creating ? 'Choose how you’ll use Clubora.' : 'Sign in to your Clubora account to continue.'}
          </p>
        </header>

        <form onSubmit={submit} aria-busy={pending}>
          {children}
          <div>
            <label htmlFor="account-email">Email address</label>
            <div className="account__input">
              <input id="account-email" type="email" name="email" autoComplete="email"
                placeholder="you@example.com" required />
            </div>
          </div>
          <div>
            <div className="account__password-label">
              <label htmlFor="account-password">Password</label>
              {creating && <span id="password-hint">At least 6 characters</span>}
            </div>
            <div className="account__input">
              <input id="account-password" type={visible ? 'text' : 'password'} name="password"
                placeholder={creating ? 'Create a password' : 'Enter your password'}
                autoComplete={creating ? 'new-password' : 'current-password'}
                minLength={creating ? 6 : undefined} required
                aria-describedby={creating ? 'password-hint' : undefined} />
              <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
                onClick={() => setVisible(value => !value)}>
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {error && <p className="account__error" role="alert"><AlertCircle size={18} />{error}</p>}
          <button className="account__submit" type="submit" disabled={pending}>
            {pending ? (
              <LatticeLoader label={creating ? 'Creating account' : 'Signing in'} cellSize={5} showTimer={false} />
            ) : (
              <>{creating ? 'Create account' : 'Sign in'} <ArrowUpRight size={18} /></>
            )}
          </button>
        </form>

        <p className="account__switch">
          {creating ? 'Already have an account?' : 'Don’t have an account?'}{' '}
          <Link className="account__link" to={`${creating ? '/login' : '/signup'}${roleSuffix}`}>
            {creating ? 'Sign in' : 'Sign up'}
          </Link>
        </p>
      </div>
    </main>
  );
}
