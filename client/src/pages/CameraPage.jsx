import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  RefreshCw,
  SwitchCamera,
  Upload,
  Images,
} from 'lucide-react';
import { fetchPublicFrames, getAssetUrl } from '../api';

const ORIENTATION_FILTERS = [
  { id: 'portrait', label: 'Portrait' },
  { id: 'landscape', label: 'Landscape' },
];

export default function CameraPage({ gallery = [], onPhotoCaptured }) {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const frameImgRef = useRef(null);
  const fallbackImgInputRef = useRef(null);
  const stageRef = useRef(null);
  const cameraReqIdRef = useRef(0);

  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  const [frames, setFrames] = useState([]);
  const [framesError, setFramesError] = useState('');
  const [orientationFilter, setOrientationFilter] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth > window.innerHeight
      ? 'landscape'
      : 'portrait'
  );
  const [selectedFrame, setSelectedFrame] = useState(null);
  const [frameAspect, setFrameAspect] = useState(null);

  const [facingMode, setFacingMode] = useState('user');
  const mirrored = facingMode === 'user';
  const [focusPoint, setFocusPoint] = useState(null);
  const [timerSeconds] = useState(0);
  const [countdown, setCountdown] = useState(null);
  const [flashActive, setFlashActive] = useState(false);

  const [cameraError, setCameraError] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const [fallbackImage, setFallbackImage] = useState(null);

  const loadFrames = useCallback(async () => {
    setFramesError('');
    try {
      const data = await fetchPublicFrames('all');
      setFrames(data);
      setSelectedFrame((prev) => {
        if (prev) {
          const stillExists = data.find((f) => f._id === prev._id);
          if (stillExists) return stillExists;
        }
        return data.find((f) => f.orientation === orientationFilter) || null;
      });
    } catch (err) {
      setFramesError(err.message || 'Could not load frames');
    }
  }, [orientationFilter]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.classList.add('camera-no-scroll');
    document.body.classList.add('camera-no-scroll');
    return () => {
      document.documentElement.classList.remove('camera-no-scroll');
      document.body.classList.remove('camera-no-scroll');
    };
  }, []);

  useEffect(() => {
    loadFrames();
  }, [loadFrames]);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    const reqId = ++cameraReqIdRef.current;
    stopStream();
    setCameraError('');
    setCameraReady(false);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API is not supported in this browser.');
      return;
    }

    const constraintsList = [
      { video: { facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false },
      { video: { facingMode }, audio: false },
      { video: true, audio: false },
    ];

    let stream = null;
    let lastError = null;

    for (const constraints of constraintsList) {
      if (reqId !== cameraReqIdRef.current) return;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        lastError = err;
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          break;
        }
      }
    }

    // If unmounted or superseded by a newer camera request, clean up and exit silently
    if (reqId !== cameraReqIdRef.current) {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      return;
    }

    if (!stream) {
      setCameraError(
        lastError?.name === 'NotAllowedError' || lastError?.name === 'PermissionDeniedError'
          ? 'Camera permission denied. Allow access or tap Retry.'
          : 'No camera detected. You can upload a photo to test frames.'
      );
      return;
    }

    streamRef.current = stream;
    try {
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      if (reqId === cameraReqIdRef.current) {
        setFallbackImage(null);
        setCameraReady(true);
      }
    } catch (err) {
      if (reqId === cameraReqIdRef.current && err?.name !== 'AbortError') {
        setCameraError('Could not start camera preview. Tap Retry.');
      }
    }
  }, [facingMode, stopStream]);

  useEffect(() => {
    const timer = setTimeout(() => {
      startCamera();
    }, 50);
    return () => {
      clearTimeout(timer);
      cameraReqIdRef.current += 1;
      stopStream();
    };
  }, [startCamera, stopStream]);

  useEffect(() => {
    setFrameAspect(null);
    const img = frameImgRef.current;
    if (img && img.complete && img.naturalWidth && img.naturalHeight) {
      setFrameAspect(img.naturalWidth / img.naturalHeight);
    }
  }, [selectedFrame?._id]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      setStageSize({ width: el.clientWidth, height: el.clientHeight });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const syncOrientation = () => {
      const detected = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
      setOrientationFilter((prev) => {
        if (prev === detected) return prev;
        const matching = frames.filter((f) => f.orientation === detected);
        setSelectedFrame(matching[0] || null);
        return detected;
      });
    };

    window.addEventListener('orientationchange', syncOrientation);
    window.addEventListener('resize', syncOrientation);
    return () => {
      window.removeEventListener('orientationchange', syncOrientation);
      window.removeEventListener('resize', syncOrientation);
    };
  }, [frames]);

  const filteredFrames = frames.filter((f) => f.orientation === orientationFilter);

  const isRotatedLandscape =
    orientationFilter === 'landscape' &&
    stageSize.width > 0 &&
    stageSize.width <= 640 &&
    stageSize.height > stageSize.width;

  const getViewfinderBoxStyle = () => {
    const fallbackRatio =
      selectedFrame?.orientation === 'portrait' ||
      (!selectedFrame && orientationFilter === 'portrait')
        ? 3 / 4
        : 4 / 3;
    const targetRatio = frameAspect || fallbackRatio;

    if (!stageSize.width || !stageSize.height) {
      return { width: '100%', height: '100%' };
    }

    if (isRotatedLandscape) {
      // Unrotated landscape box that becomes full-width vertical after rotate(-90deg)
      const height = stageSize.width;
      const width = Math.min(stageSize.height, Math.round(height * targetRatio));
      return { width: `${width}px`, height: `${height}px` };
    }

    const stageRatio = stageSize.width / stageSize.height;
    let width;
    let height;

    if (stageRatio > targetRatio) {
      height = stageSize.height;
      width = Math.round(stageSize.height * targetRatio);
    } else {
      width = stageSize.width;
      height = Math.round(stageSize.width / targetRatio);
    }

    return { width: `${width}px`, height: `${height}px` };
  };

  const getOrientationClass = () => {
    if (selectedFrame) return selectedFrame.orientation;
    return orientationFilter === 'portrait' ? 'portrait' : 'landscape';
  };

  const compositeAndCapture = useCallback(async () => {
    const video = videoRef.current;
    const hasVideo = cameraReady && video && video.videoWidth > 0;

    if (!hasVideo && !fallbackImage) return;

    const isPortrait =
      selectedFrame?.orientation === 'portrait' ||
      (!selectedFrame && orientationFilter === 'portrait');

    let canvasW = isPortrait ? 1080 : 1440;
    let canvasH = isPortrait ? 1440 : 1080;

    let loadedFrameImg = null;
    if (selectedFrame) {
      loadedFrameImg = await new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = getAssetUrl(selectedFrame.imageUrl);
      }).catch(() => null);

      if (loadedFrameImg && loadedFrameImg.naturalWidth && loadedFrameImg.naturalHeight) {
        const ratio = loadedFrameImg.naturalWidth / loadedFrameImg.naturalHeight;
        if (ratio >= 1) {
          canvasW = 1440;
          canvasH = Math.round(1440 / ratio);
        } else {
          canvasH = 1440;
          canvasW = Math.round(1440 * ratio);
        }
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');

    let sourceEl = video;
    let srcW = video?.videoWidth || 0;
    let srcH = video?.videoHeight || 0;

    if (!hasVideo && fallbackImage) {
      const bgImg = await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.src = fallbackImage;
      });
      sourceEl = bgImg;
      srcW = bgImg.naturalWidth;
      srcH = bgImg.naturalHeight;
    }

    if (sourceEl && srcW > 0 && srcH > 0) {
      if (isRotatedLandscape) {
        ctx.save();
        ctx.translate(canvasW / 2, canvasH / 2);
        ctx.rotate(-Math.PI / 2);
        if (mirrored && hasVideo) {
          ctx.scale(-1, 1);
        }
        const rotRatio = canvasH / canvasW;
        const srcRatio = srcW / srcH;
        let drawW = canvasH;
        let drawH = canvasW;
        if (srcRatio > rotRatio) {
          drawW = canvasW * srcRatio;
        } else {
          drawH = canvasH / srcRatio;
        }
        ctx.drawImage(sourceEl, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      } else {
        const canvasRatio = canvasW / canvasH;
        const sourceRatio = srcW / srcH;

        let sx = 0;
        let sy = 0;
        let sWidth = srcW;
        let sHeight = srcH;

        if (sourceRatio > canvasRatio) {
          sWidth = srcH * canvasRatio;
          sx = (srcW - sWidth) / 2;
        } else {
          sHeight = srcW / canvasRatio;
          sy = (srcH - sHeight) / 2;
        }

        ctx.save();
        if (mirrored && hasVideo) {
          ctx.translate(canvasW, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(sourceEl, sx, sy, sWidth, sHeight, 0, 0, canvasW, canvasH);
        ctx.restore();
      }
    }

    if (loadedFrameImg) {
      ctx.drawImage(loadedFrameImg, 0, 0, canvasW, canvasH);
    }

    const dataUrl = canvas.toDataURL('image/png');
    const photoRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dataUrl,
      frameTitle: selectedFrame ? selectedFrame.title : 'No Frame',
      orientation: isPortrait ? 'portrait' : 'landscape',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 240);

    onPhotoCaptured?.(photoRecord);
  }, [cameraReady, fallbackImage, isRotatedLandscape, mirrored, onPhotoCaptured, orientationFilter, selectedFrame]);

  const handleCaptureClick = () => {
    if (countdown !== null) return;
    if (timerSeconds === 0) {
      compositeAndCapture();
      return;
    }

    let remaining = timerSeconds;
    setCountdown(remaining);
    const interval = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(interval);
        setCountdown(null);
        compositeAndCapture();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const handleFallbackPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setFallbackImage(reader.result);
    reader.readAsDataURL(file);
  };

  const handleModeChange = (mode) => {
    setOrientationFilter(mode);
    const matching = frames.filter((f) => f.orientation === mode);
    setSelectedFrame(matching[0] || null);
  };

  const handleViewfinderTap = (e) => {
    if (!cameraReady && !fallbackImage) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setFocusPoint({ x, y, key: Date.now() });
    setTimeout(() => {
      setFocusPoint((curr) => (curr && Date.now() - curr.key >= 850 ? null : curr));
    }, 900);
  };

  const latestPhoto = gallery[0] || null;

  const viewfinderBoxStyle = getViewfinderBoxStyle();

  const getVideoStyle = () => {
    if (!isRotatedLandscape) return undefined;
    return {
      position: 'absolute',
      top: '50%',
      left: '50%',
      width: viewfinderBoxStyle.height,
      height: viewfinderBoxStyle.width,
      transform: `translate(-50%, -50%) rotate(-90deg)${mirrored ? ' scaleX(-1)' : ''}`,
    };
  };

  return (
    <div className="android-cam">
      {/* Center Live Viewfinder */}
      <div className={`cam-stage ${orientationFilter}`} ref={stageRef}>
        <div
          className={`cam-viewfinder ${getOrientationClass()} ${
            isRotatedLandscape ? 'rotated-right' : ''
          }`}
          style={viewfinderBoxStyle}
          onClick={handleViewfinderTap}
        >
          {cameraError && !fallbackImage ? (
            <div className="camera-fallback">
              <Camera size={38} className="muted-icon" />
              <p>{cameraError}</p>
              <div className="fallback-actions">
                <button type="button" className="btn-secondary" onClick={startCamera}>
                  <RefreshCw size={15} /> Retry
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => fallbackImgInputRef.current?.click()}
                >
                  <Upload size={15} /> Upload Photo
                </button>
              </div>
            </div>
          ) : fallbackImage && !cameraReady ? (
            <img
              src={fallbackImage}
              alt="Backdrop"
              className="viewfinder-video"
              style={getVideoStyle()}
            />
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`viewfinder-video ${mirrored && !isRotatedLandscape ? 'mirrored' : ''}`}
              style={getVideoStyle()}
            />
          )}

          <input
            ref={fallbackImgInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleFallbackPhotoUpload}
          />

          {selectedFrame && (
            <img
              ref={frameImgRef}
              src={getAssetUrl(selectedFrame.imageUrl)}
              alt={selectedFrame.title}
              className="frame-overlay"
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                if (naturalWidth && naturalHeight) {
                  setFrameAspect(naturalWidth / naturalHeight);
                }
              }}
            />
          )}

          {countdown !== null && (
            <div className="countdown-overlay">
              <span>{countdown}</span>
            </div>
          )}

          {focusPoint && (
            <div
              key={focusPoint.key}
              className="cam-focus-ring"
              style={{ left: `${focusPoint.x}%`, top: `${focusPoint.y}%` }}
              aria-hidden="true"
            />
          )}

          {flashActive && <div className="shutter-flash" />}
        </div>
      </div>

      {/* Bottom Native Android Camera Deck */}
      <footer className="cam-bottom-deck native">
        {framesError && <div className="cam-error-toast">{framesError}</div>}

        {/* Text-only Mode Row: Portrait | Landscape */}
        <div className="cam-mode-row">
          {ORIENTATION_FILTERS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`cam-mode-text ${orientationFilter === tab.id ? 'active' : ''}`}
              onClick={() => handleModeChange(tab.id)}
            >
              <span>{tab.label}</span>
              {orientationFilter === tab.id && <span className="cam-mode-dot" />}
            </button>
          ))}
        </div>

        {/* Bottom Shutter Row: View Photos (left) | Shutter | Swap Camera (right) */}
        <div className="cam-shutter-bar native">
          <button
            type="button"
            className="cam-squircle-btn"
            onClick={() => navigate('/gallery')}
            title={latestPhoto ? 'Open Gallery' : 'No photos yet'}
            aria-label="View photos"
          >
            {latestPhoto ? (
              <img
                src={latestPhoto.dataUrl}
                alt="Latest capture"
                className="squircle-gallery-preview"
              />
            ) : (
              <Images size={22} />
            )}
          </button>

          <button
            type="button"
            className="android-shutter-btn native"
            onClick={handleCaptureClick}
            disabled={(!cameraReady && !fallbackImage) || countdown !== null}
            aria-label="Take Photo"
          >
            <span className="android-shutter-inner" />
          </button>

          <button
            type="button"
            className="cam-flip-btn"
            onClick={() => setFacingMode((f) => (f === 'user' ? 'environment' : 'user'))}
            title="Switch front/back camera"
            aria-label="Swap camera"
          >
            <SwitchCamera size={24} strokeWidth={1.75} />
          </button>
        </div>
      </footer>
    </div>
  );
}
