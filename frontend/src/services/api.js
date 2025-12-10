const API_BASE = 'http://127.0.0.1:8000/api-rtub';

const getToken = () => localStorage.getItem('token');

const apiCall = async (endpoint, options = {}) => {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  // Handle empty responses (like 204 No Content)
  let data = null;
  if (response.status !== 204 && response.status !== 205) {
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (e) {
        // If parsing fails, return empty object
        data = null;
      }
    }
  }

  if (!response.ok) {
    throw { status: response.status, ...data };
  }

  return data || {};
};

const apiCallFormData = async (endpoint, formData, method = 'POST') => {
  const token = getToken();
  const headers = {};

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: formData,
  });

  // Handle empty responses (like 204 No Content)
  let data = null;
  if (response.status !== 204 && response.status !== 205) {
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (e) {
        // If parsing fails, return empty object
        data = null;
      }
    }
  }

  if (!response.ok) {
    throw { status: response.status, ...data };
  }

  return data || {};
};

export const api = {
  registration: (formData) => apiCallFormData('/registration', formData, 'POST'),

  authorization: (data) => apiCall('/authorization', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  logout: () => apiCall('/logout', { method: 'GET' }),

  me: () => apiCall('/me', { method: 'GET' }),

  getChannel: (nickname, page = 1) => {
    const query = new URLSearchParams({ page }).toString();
    return apiCall(`/channels/${nickname}?${query}`, { method: 'GET' });
  },

  supportAuthor: (nickname, sum) => apiCall(`/channels/${nickname}`, {
    method: 'POST',
    body: JSON.stringify({ sum }),
  }),

  getVideos: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiCall(`/videos?${query}`, { method: 'GET' });
  },

  getVideo: (videoId) => apiCall(`/videos/${videoId}`, { method: 'GET' }),

  createVideo: (formData) => apiCallFormData('/videos', formData, 'POST'),

  updateVideo: (videoId, formData) => apiCallFormData(`/videos/${videoId}`, formData, 'PATCH'),

  deleteVideo: (videoId) => apiCall(`/videos/${videoId}`, { method: 'DELETE' }),
};

