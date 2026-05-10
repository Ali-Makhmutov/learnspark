const API_ROOT = '/api'

async function request(path, { token, body, headers, ...options } = {}) {
  const response = await fetch(`${API_ROOT}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }

  return data
}

export const api = {
  login: (body) => request('/auth/login', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  me: (token) => request('/auth/me', { token }),
  logout: (token) => request('/auth/logout', { method: 'POST', token }),
  getCourse: (token) => request('/course', { token }),
  getLesson: (lessonId, token) => request(`/lessons/${lessonId}`, { token }),
  completeVideo: (lessonId, token) => request(`/lessons/${lessonId}/video-complete`, { method: 'POST', token }),
  getQuiz: (lessonId, token) => request(`/quizzes/${lessonId}`, { token }),
  submitQuiz: (lessonId, answers, token) => request(`/quizzes/${lessonId}/submit`, { method: 'POST', token, body: { answers } }),
  getCoding: (lessonId, token) => request(`/coding/${lessonId}`, { token }),
  submitCoding: (lessonId, code, token) => request(`/coding/${lessonId}/submit`, { method: 'POST', token, body: { code } }),
  requestAiCodingHint: (lessonId, code, token) =>
    request(`/coding/${lessonId}/ai-hint`, { method: 'POST', token, body: { code } }),
  getAssistantHistory: (token) => request('/assistant/history', { token }),
  sendAssistantMessage: (body, token) => request('/assistant/chat', { method: 'POST', token, body }),
}
