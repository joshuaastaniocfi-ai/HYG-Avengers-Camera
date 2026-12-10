import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Trash2,
  Images,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

export default function GalleryPage({ gallery, onDeletePhoto, onClearGallery }) {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(null);

  const activePhoto = activeIndex !== null ? gallery[activeIndex] || null : null;

  const downloadPhoto = (photo) => {
    const a = document.createElement('a');
    a.href = photo.dataUrl;
    const slug = photo.frameTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `doomsday-cam-${slug}-${Date.now()}.png`;
    a.click();
  };

  const handleDelete = (id) => {
    onDeletePhoto(id);
    if (activeIndex !== null) {
      if (gallery.length <= 1) {
        setActiveIndex(null);
      } else if (activeIndex >= gallery.length - 1) {
        setActiveIndex(gallery.length - 2);
      }
    }
  };

  return (
    <div className="gallery-page">
      <header className="gallery-topbar">
        <button
          type="button"
          className="gallery-icon-btn"
          onClick={() => navigate('/')}
          aria-label="Back to Camera"
        >
          <ArrowLeft size={22} />
        </button>

        <div className="gallery-title-wrap">
          <h1>Photos</h1>
          <span>{gallery.length} {gallery.length === 1 ? 'capture' : 'captures'}</span>
        </div>

        {gallery.length > 0 ? (
          <button
            type="button"
            className="gallery-clear-btn"
            onClick={() => {
              setActiveIndex(null);
              onClearGallery();
            }}
          >
            <Trash2 size={16} />
            <span>Clear</span>
          </button>
        ) : (
          <span style={{ width: 40 }} />
        )}
      </header>

      {gallery.length === 0 ? (
        <div className="gallery-empty">
          <Images size={48} className="muted-icon" />
          <h2>No photos yet</h2>
          <p>Capture photos in the camera to view and download them here.</p>
          <button type="button" className="btn-primary" onClick={() => navigate('/')}>
            Open Camera
          </button>
        </div>
      ) : (
        <div className="gallery-grid-wrap">
          <div className="gallery-grid">
            {gallery.map((photo, index) => (
              <div key={photo.id} className="gallery-card">
                <button
                  type="button"
                  className="gallery-card-media"
                  onClick={() => setActiveIndex(index)}
                >
                  <img src={photo.dataUrl} alt={photo.frameTitle} />
                </button>
                <div className="gallery-card-footer">
                  <div className="gallery-card-info">
                    <strong>{photo.frameTitle}</strong>
                    <span>{photo.createdAt}</span>
                  </div>
                  <div className="gallery-card-actions">
                    <button
                      type="button"
                      className="gallery-mini-btn"
                      onClick={() => downloadPhoto(photo)}
                      title="Save PNG"
                    >
                      <Download size={16} />
                    </button>
                    <button
                      type="button"
                      className="gallery-mini-btn danger"
                      onClick={() => handleDelete(photo.id)}
                      title="Delete photo"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fullscreen Single-Photo Viewer inside Gallery */}
      {activePhoto && (
        <div className="gallery-viewer">
          <div className="gallery-viewer-top">
            <button
              type="button"
              className="gallery-icon-btn"
              onClick={() => setActiveIndex(null)}
              aria-label="Close viewer"
            >
              <X size={22} />
            </button>
            <div className="gallery-viewer-meta">
              <strong>{activePhoto.frameTitle}</strong>
              <span>{activePhoto.orientation} • {activePhoto.createdAt}</span>
            </div>
            <div className="gallery-viewer-actions">
              <button
                type="button"
                className="gallery-icon-btn"
                onClick={() => downloadPhoto(activePhoto)}
                title="Save PNG"
              >
                <Download size={20} />
              </button>
              <button
                type="button"
                className="gallery-icon-btn danger"
                onClick={() => handleDelete(activePhoto.id)}
                title="Delete photo"
              >
                <Trash2 size={20} />
              </button>
            </div>
          </div>

          <div className="gallery-viewer-stage">
            {activeIndex > 0 && (
              <button
                type="button"
                className="gallery-nav-btn prev"
                onClick={() => setActiveIndex((i) => i - 1)}
                aria-label="Previous photo"
              >
                <ChevronLeft size={26} />
              </button>
            )}

            <img src={activePhoto.dataUrl} alt={activePhoto.frameTitle} />

            {activeIndex < gallery.length - 1 && (
              <button
                type="button"
                className="gallery-nav-btn next"
                onClick={() => setActiveIndex((i) => i + 1)}
                aria-label="Next photo"
              >
                <ChevronRight size={26} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
