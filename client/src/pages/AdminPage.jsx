import { useEffect, useState, useCallback, useRef } from 'react';
import {
  ShieldCheck,
  Upload,
  Trash2,
  Eye,
  EyeOff,
  LogOut,
  Plus,
  Image as ImageIcon,
  Lock,
  CheckCircle2,
  RectangleVertical,
  RectangleHorizontal,
} from 'lucide-react';
import {
  adminLogin,
  verifyAdminToken,
  fetchAdminFrames,
  createFrame,
  updateFrame,
  deleteFrame,
  getAssetUrl,
} from '../api';

const TOKEN_KEY = 'doomsday_admin_token';

export default function AdminPage() {
  const fileInputRef = useRef(null);

  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [authChecked, setAuthChecked] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [frames, setFrames] = useState([]);
  const [loadingFrames, setLoadingFrames] = useState(false);
  const [filterOrientation, setFilterOrientation] = useState('all');

  // Upload form state
  const [title, setTitle] = useState('');
  const [orientation, setOrientation] = useState('portrait');
  const [category, setCategory] = useState('Custom');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadFrames = useCallback(async (activeToken) => {
    setLoadingFrames(true);
    try {
      const data = await fetchAdminFrames(activeToken);
      setFrames(data);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoadingFrames(false);
    }
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      if (!token) {
        setAuthChecked(true);
        return;
      }
      try {
        await verifyAdminToken(token);
        await loadFrames(token);
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
      } finally {
        setAuthChecked(true);
      }
    };
    checkAuth();
  }, [token, loadFrames]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const data = await adminLogin(passcode);
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setPasscode('');
    } catch (err) {
      setAuthError(err.message || 'Invalid passcode');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setFrames([]);
  };

  const handleFileChange = (file) => {
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleCreateFrame = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!title.trim()) {
      setFeedback({ type: 'error', message: 'Please enter a frame title.' });
      return;
    }
    if (!imageFile) {
      setFeedback({ type: 'error', message: 'Please select a transparent PNG, WebP, or SVG frame.' });
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('orientation', orientation);
    formData.append('category', category.trim() || 'Custom');
    formData.append('image', imageFile);

    setSubmitting(true);
    try {
      const created = await createFrame(token, formData);
      setFrames((prev) => [created, ...prev]);
      setTitle('');
      setCategory('Custom');
      setImageFile(null);
      setPreviewUrl('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFeedback({
        type: 'success',
        message: `Added "${created.title}" (${created.orientation}) — now live on the Camera page!`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (frame) => {
    try {
      const updated = await updateFrame(token, frame._id, { isActive: !frame.isActive });
      setFrames((prev) => prev.map((f) => (f._id === frame._id ? updated : f)));
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleChangeOrientation = async (frame, nextOrientation) => {
    if (frame.orientation === nextOrientation) return;
    try {
      const updated = await updateFrame(token, frame._id, { orientation: nextOrientation });
      setFrames((prev) => prev.map((f) => (f._id === frame._id ? updated : f)));
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleDelete = async (frame) => {
    try {
      await deleteFrame(token, frame._id);
      setFrames((prev) => prev.filter((f) => f._id !== frame._id));
      setFeedback({ type: 'success', message: `Deleted "${frame.title}".` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  if (!authChecked) {
    return (
      <div className="admin-center">
        <div className="login-card">Verifying admin session...</div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="admin-center">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="login-icon">
            <Lock size={28} />
          </div>
          <h1>Admin Portal</h1>
          <p>Sign in to upload, organize, and manage custom Portrait &amp; Landscape camera frames.</p>

          {authError && <div className="error-banner">{authError}</div>}

          <label className="field">
            <span>Admin Passcode</span>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter admin passcode"
              required
              autoFocus
            />
          </label>

          <button type="submit" className="btn-primary full-width" disabled={loggingIn}>
            <ShieldCheck size={17} />
            {loggingIn ? 'Signing in...' : 'Unlock Admin Portal'}
          </button>

          <p className="login-hint">
            Default dev passcode: <code>doomsday2026</code> (configured in <code>server/.env</code>)
          </p>
        </form>
      </div>
    );
  }

  const filteredFrames = frames.filter((f) =>
    filterOrientation === 'all' ? true : f.orientation === filterOrientation
  );

  const portraitCount = frames.filter((f) => f.orientation === 'portrait').length;
  const landscapeCount = frames.filter((f) => f.orientation === 'landscape').length;

  return (
    <div className="admin-layout">
      <div className="admin-header">
        <div>
          <h1>
            <ShieldCheck size={24} /> Frame Manager
          </h1>
          <p>
            Upload transparent PNG, WebP, or SVG overlays. Active frames immediately appear on the Camera page.
          </p>
        </div>

        <div className="admin-stats">
          <div className="stat-pill">
            <span>Total</span>
            <strong>{frames.length}</strong>
          </div>
          <div className="stat-pill">
            <span>Portrait</span>
            <strong>{portraitCount}</strong>
          </div>
          <div className="stat-pill">
            <span>Landscape</span>
            <strong>{landscapeCount}</strong>
          </div>
          <button type="button" className="btn-secondary" onClick={handleLogout}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </div>

      {feedback.message && (
        <div className={feedback.type === 'error' ? 'error-banner' : 'success-banner'}>
          {feedback.type === 'success' && <CheckCircle2 size={16} />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="admin-grid">
        {/* Upload New Frame Card */}
        <section className="admin-card">
          <h2>
            <Plus size={18} /> Add New Frame
          </h2>

          <form className="upload-form" onSubmit={handleCreateFrame}>
            <label className="field">
              <span>Frame Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Doomsday Gala Portrait"
                maxLength={80}
                required
              />
            </label>

            <div className="field">
              <span>Orientation</span>
              <div className="orientation-picker">
                <button
                  type="button"
                  className={`orient-option ${orientation === 'portrait' ? 'active' : ''}`}
                  onClick={() => setOrientation('portrait')}
                >
                  <RectangleVertical size={20} />
                  <div>
                    <strong>Portrait</strong>
                    <small>Vertical (3:4 / 9:16)</small>
                  </div>
                </button>
                <button
                  type="button"
                  className={`orient-option ${orientation === 'landscape' ? 'active' : ''}`}
                  onClick={() => setOrientation('landscape')}
                >
                  <RectangleHorizontal size={20} />
                  <div>
                    <strong>Landscape</strong>
                    <small>Horizontal (4:3 / 16:9)</small>
                  </div>
                </button>
              </div>
            </div>

            <label className="field">
              <span>Category / Tag</span>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Event, Hero, Minimal"
                maxLength={40}
              />
            </label>

            <div className="field">
              <span>Frame Overlay Image (PNG / WebP / SVG with transparency)</span>
              <div
                className="dropzone"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileChange(e.dataTransfer.files?.[0]);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/webp,image/svg+xml,image/jpeg,image/gif"
                  hidden
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />

                {previewUrl ? (
                  <div className={`dropzone-preview ${orientation}`}>
                    <div className="checkerboard-bg">
                      <img src={previewUrl} alt="Frame preview" />
                    </div>
                    <span className="file-name">{imageFile?.name}</span>
                  </div>
                ) : (
                  <div className="dropzone-empty">
                    <ImageIcon size={28} />
                    <span>Click or drag &amp; drop a frame image</span>
                    <small>Max 10MB • Transparent center recommended</small>
                  </div>
                )}
              </div>
            </div>

            <button type="submit" className="btn-primary full-width" disabled={submitting}>
              <Upload size={16} />
              {submitting ? 'Uploading Frame...' : 'Publish Frame to Camera'}
            </button>
          </form>
        </section>

        {/* Existing Frames List */}
        <section className="admin-card">
          <div className="list-header">
            <h2>Uploaded Frames</h2>
            <div className="filter-tabs compact">
              {['all', 'portrait', 'landscape'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`filter-tab ${filterOrientation === tab ? 'active' : ''}`}
                  onClick={() => setFilterOrientation(tab)}
                >
                  {tab === 'all' ? 'All' : tab}
                </button>
              ))}
            </div>
          </div>

          {loadingFrames ? (
            <div className="empty-state">Loading frames...</div>
          ) : filteredFrames.length === 0 ? (
            <div className="empty-state">No frames found in this category.</div>
          ) : (
            <div className="admin-frames-list">
              {filteredFrames.map((frame) => (
                <div
                  key={frame._id}
                  className={`admin-frame-item ${!frame.isActive ? 'inactive' : ''}`}
                >
                  <div className={`admin-frame-thumb checkerboard-bg ${frame.orientation}`}>
                    <img src={getAssetUrl(frame.imageUrl)} alt={frame.title} />
                  </div>

                  <div className="admin-frame-info">
                    <div className="admin-frame-title-row">
                      <strong>{frame.title}</strong>
                      {!frame.isActive && <span className="badge badge-muted">Hidden</span>}
                    </div>
                    <div className="admin-frame-meta">
                      <span className={`badge badge-${frame.orientation}`}>
                        {frame.orientation}
                      </span>
                      <span className="frame-card-cat">{frame.category}</span>
                    </div>

                    <div className="admin-frame-controls">
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() =>
                          handleChangeOrientation(
                            frame,
                            frame.orientation === 'portrait' ? 'landscape' : 'portrait'
                          )
                        }
                        title="Switch Portrait / Landscape"
                      >
                        Switch to {frame.orientation === 'portrait' ? 'Landscape' : 'Portrait'}
                      </button>

                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => handleToggleActive(frame)}
                        title={frame.isActive ? 'Hide from camera' : 'Show on camera'}
                      >
                        {frame.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                        <span>{frame.isActive ? 'Hide' : 'Show'}</span>
                      </button>

                      <button
                        type="button"
                        className="mini-btn danger"
                        onClick={() => handleDelete(frame)}
                        title="Delete frame"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
