import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import CluboraMark from '../components/CluboraMark';
import './NotFound.css';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="not-found ink-landscape">
      <header className="not-found__bar">
        <Link to="/" className="not-found__brand">
          <CluboraMark size={26} />
          <span>Clubora</span>
        </Link>
        <Link to="/login" className="not-found__signin">
          Sign in <ArrowUpRight size={15} />
        </Link>
      </header>

      <main className="not-found__main">
        <p className="not-found__eyebrow">Error 404</p>
        <h1 className="not-found__code">404</h1>
        <h2 className="not-found__title">Page not found</h2>
        <p className="not-found__copy">
          The page you are looking for does not exist or may have moved to a different route.
        </p>
        <div className="not-found__actions">
          <Link to="/" className="not-found__primary">
            Back to Home <ArrowUpRight size={16} />
          </Link>
          <button type="button" className="not-found__secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Go back
          </button>
        </div>
      </main>
    </div>
  );
}
