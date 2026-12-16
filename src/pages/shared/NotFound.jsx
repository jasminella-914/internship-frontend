import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="center-page">
      <div className="card narrow">
        <h1>404 – Page not found</h1>
        <p className="muted">The page you are looking for does not exist.</p>
        <Link className="btn" to="/">Back to home</Link>
      </div>
    </div>
  );
}
