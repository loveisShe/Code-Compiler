const API_BASE_URL = (process.env.REACT_APP_API_URL || '/api').replace(/\/+$/, '');

function getStoredToken() {
  try {
    return localStorage.getItem('codetrack_token') || null;
  } catch {
    return null;
  }
}

async function request(path, { method = 'GET', body, token, requiresAuth = false } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const authToken = token || (requiresAuth ? getStoredToken() : null);
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    const networkError = new Error('Unable to reach backend server. Check that the server is running.');
    networkError.status = 0;
    networkError.isNetworkError = true;
    throw networkError;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = { message: text };
  }

  if (!response.ok) {
    if (response.status === 401 && authToken && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('codetrack:unauthorized'));
    }
    const message =
      data?.error ||
      data?.message ||
      `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const authApi = {
  signup: (payload) =>
    request('/auth/signup', { method: 'POST', body: payload }),

  login: (payload) =>
    request('/auth/login', { method: 'POST', body: payload }),

  getMe: (token) =>
    request('/auth/getme', { method: 'GET', token, requiresAuth: true }),

  forgotPassword: (payload) =>
    request('/auth/forgot-password', { method: 'POST', body: payload }),

  resetPassword: (payload) =>
    request('/auth/reset-password', { method: 'POST', body: payload }),
};

export const problemsApi = {
  getAll: ({ page = 1, limit = 20, difficulty = '', topic = '', search = '' } = {}) => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (difficulty) params.set('difficulty', difficulty);
    if (topic) params.set('topic', topic);
    if (search) params.set('search', search);
    return request(`/problems/getAllProblem?${params.toString()}`);
  },

  getById: (id) => request(`/problems/${encodeURIComponent(id)}`),
};

export const testCasesApi = {
  getPublicByProblemId: (problemId) =>
    request(`/testcases/${encodeURIComponent(problemId)}`),
};

export const compilerApi = {
  run: ({ code, language, input = '' }, token) =>
    request('/compiler/run', {
      method: 'POST',
      body: { code, language, input },
      token,
      requiresAuth: true,
    }),
};

export const submissionsApi = {
  submit: ({ problemId, language, code }, token) =>
    request('/submission', {
      method: 'POST',
      body: { problemId, language, code },
      token,
      requiresAuth: true,
    }),

  getHistory: ({ problemId = '', status = '', language = '', page = 1, limit = 10 } = {}, token) => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (problemId) params.set('problemId', problemId);
    if (status) params.set('status', status);
    if (language) params.set('language', language);
    return request(`/submission/history?${params.toString()}`, {
      method: 'GET',
      token,
      requiresAuth: true,
    });
  },

  getById: (id, token) =>
    request(`/submission/${encodeURIComponent(id)}`, {
      method: 'GET',
      token,
      requiresAuth: true,
    }),
};

export { API_BASE_URL };
