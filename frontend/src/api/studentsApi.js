const RAW_API_URL =
  import.meta.env.VITE_API_URL !== undefined
    ? import.meta.env.VITE_API_URL
    : import.meta.env.DEV
      ? 'http://localhost:5000'
      : '';
const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

export class ApiClientError extends Error {
  constructor(message, status = 500, fieldErrors = null) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }
    throw new ApiClientError(
      'Unable to reach the server. Please verify the backend is running.',
      0
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiClientError(
      payload?.message || `Request failed with status ${response.status}.`,
      response.status,
      payload?.errors || null
    );
  }

  return payload;
}

export function fetchStudents({ search = '', department = '', status = '' } = {}, signal) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (department.trim()) params.set('department', department.trim());
  if (status.trim()) params.set('status', status.trim());

  const query = params.toString();
  return request(`/api/students${query ? `?${query}` : ''}`, { signal });
}

export function createStudent(studentData) {
  return request('/api/students', {
    method: 'POST',
    body: JSON.stringify(studentData),
  });
}

export function updateStudent(id, studentData) {
  return request(`/api/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(studentData),
  });
}

export function deleteStudent(id) {
  return request(`/api/students/${id}`, {
    method: 'DELETE',
  });
}
