import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { isEntryPathname } from '../utils/routing';
import './NotFound.css';

const DEFAULT_MESSAGE = "The page you are looking for doesn't exist or may have been moved.";

export default function NotFound({
  title = 'Page Not Found',
  message = DEFAULT_MESSAGE,
}) {
  const navigate = useNavigate();
  const isEntryPath = typeof window === 'undefined' || isEntryPathname(window.location.pathname);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `404 — ${title} | Clubora`;
    return () => {
      document.title = previousTitle;
    };
  }, [title]);

  const handleGoBack = () => {
    if (!isEntryPath) {
      try {
        if (document.referrer && new URL(document.referrer).origin === window.location.origin) {
          window.history.back();
          return;
        }
      } catch {
        // Ignore malformed referrer URLs and fall back to home navigation.
      }
      window.location.assign('/');
      return;
    }

    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="not-found">
      <main className="not-found__main" aria-labelledby="not-found-heading">
        <p className="not-found__eyebrow">Error 404</p>
        <h1 className="not-found__code" aria-label="404">404</h1>
        <h2 id="not-found-heading" className="not-found__title">{title}</h2>
        <p className="not-found__copy">{message}</p>
        <nav className="not-found__actions" aria-label="Recovery actions">
          {isEntryPath ? (
            <Link to="/" className="not-found__primary">
              Go to Home <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <a href="/" className="not-found__primary">
              Go to Home <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          )}
          <button type="button" className="not-found__secondary" onClick={handleGoBack}>
            <ArrowLeft size={16} aria-hidden="true" /> Go Back
          </button>
        </nav>
      </main>
    </div>
  );
}
