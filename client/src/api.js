const API_BASE = import.meta.env.VITE_API_URL || '';

export const getAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  return `${API_BASE}${path}`;
};

const handleResponse = async (res) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
};

export const fetchPublicFrames = async (orientation = 'all') => {
  const query =
    orientation === 'portrait' || orientation === 'landscape'
      ? `?orientation=${orientation}`
      : '';
  const res = await fetch(`${API_BASE}/api/frames${query}`);
  return handleResponse(res);
};

export const adminLogin = async (passcode) => {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return handleResponse(res);
};

export const verifyAdminToken = async (token) => {
  const res = await fetch(`${API_BASE}/api/auth/verify`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleResponse(res);
};

export const fetchAdminFrames = async (token) => {
  const res = await fetch(`${API_BASE}/api/frames/all`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleResponse(res);
};

export const createFrame = async (token, formData) => {
  const res = await fetch(`${API_BASE}/api/frames`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  return handleResponse(res);
};

export const updateFrame = async (token, id, payload) => {
  const isFormData = payload instanceof FormData;
  const res = await fetch(`${API_BASE}/api/frames/${id}`, {
    method: 'PATCH',
    headers: isFormData
      ? { Authorization: `Bearer ${token}` }
      : {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
    body: isFormData ? payload : JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const deleteFrame = async (token, id) => {
  const res = await fetch(`${API_BASE}/api/frames/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleResponse(res);
};
