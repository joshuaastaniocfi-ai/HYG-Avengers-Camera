import { Link, useLocation } from 'react-router-dom';
import { Camera, ShieldCheck, Aperture } from 'lucide-react';

export default function Navbar() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <Aperture size={22} />
          </span>
          <div>
            <span className="brand-title">DOOMSDAY CAM</span>
            <span className="brand-sub">Custom Frame Studio</span>
          </div>
        </Link>

        <nav className="nav-links">
          <Link to="/" className={`nav-link ${!isAdmin ? 'active' : ''}`}>
            <Camera size={16} />
            <span>Camera</span>
          </Link>
          <Link to="/admin" className={`nav-link ${isAdmin ? 'active' : ''}`}>
            <ShieldCheck size={16} />
            <span>Admin Portal</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
