const API = '/api'

async function request(params = {}, options = {}) {
  const query = new URLSearchParams(params).toString()
  const response = await fetch(`${API}${query ? `?${query}` : ''}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'Request failed')
  return result
}

export const api = {
  login: (username, password) => request({ action: 'login' }, { method: 'POST', body: JSON.stringify({ username, password }) }),
  logout: () => request({ action: 'logout' }, { method: 'POST', body: '{}' }),
  me: () => request({ action: 'me' }),
  dashboard: () => request({ action: 'dashboard' }),
  list: (resource) => request({ resource }),
  create: (resource, data) => request({ resource }, { method: 'POST', body: JSON.stringify(data) }),
  update: (resource, id, data) => request({ resource, id }, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (resource, id) => request({ resource, id }, { method: 'DELETE' }),
}
