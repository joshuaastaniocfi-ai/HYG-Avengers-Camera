import { useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import CameraPage from './pages/CameraPage';
import GalleryPage from './pages/GalleryPage';
import AdminPage from './pages/AdminPage';

function AppLayout() {
  const location = useLocation();
  const isCameraRoute = location.pathname === '/';
  const isGalleryRoute = location.pathname === '/gallery';
  const hideNavbar = isCameraRoute || isGalleryRoute;

  const [gallery, setGallery] = useState([]);

  const handlePhotoCaptured = useCallback((photo) => {
    setGallery((prev) => [photo, ...prev]);
  }, []);

  const handleDeletePhoto = useCallback((id) => {
    setGallery((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleClearGallery = useCallback(() => {
    setGallery([]);
  }, []);

  return (
    <div className={`app-shell ${isCameraRoute ? 'camera-mode' : ''}`}>
      {!hideNavbar && <Navbar />}
      <main className={isCameraRoute ? 'camera-main' : isGalleryRoute ? 'gallery-main' : 'app-main'}>
        <Routes>
          <Route
            path="/"
            element={<CameraPage gallery={gallery} onPhotoCaptured={handlePhotoCaptured} />}
          />
          <Route
            path="/gallery"
            element={
              <GalleryPage
                gallery={gallery}
                onDeletePhoto={handleDeletePhoto}
                onClearGallery={handleClearGallery}
              />
            }
          />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
