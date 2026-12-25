const TOKEN_KEY = 'kalasphere_token'

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
}
export function setToken(token) {
  try { token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY) } catch { /* ignore */ }
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.status = status
    this.data = data
  }
}

export async function api(path, options = {}) {
  const token = getToken()
  const headers = { ...(options.headers || {}) }
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(path.startsWith('/') ? `/api${path}` : path, {
    ...options,
    headers,
    body: options.body && !(options.body instanceof FormData) && typeof options.body !== 'string'
      ? JSON.stringify(options.body)
      : options.body,
  })

  const text = await res.text()
  let data = {}
  try { data = text ? JSON.parse(text) : {} } catch { data = { message: text } }
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status, data)
  return data
}

export const apiGet = (path) => api(path)
export const apiPost = (path, body) => api(path, { method: 'POST', body })
export const apiPatch = (path, body) => api(path, { method: 'PATCH', body })
export const apiPut = (path, body) => api(path, { method: 'PUT', body })
export const apiDelete = (path) => api(path, { method: 'DELETE' })

export const endpoints = {
  status: () => apiGet('/status'),
  home: () => apiGet('/home'),
  categories: () => apiGet('/categories'),
  category: (id) => apiGet(`/categories/${id}`),
  creators: (params = {}) => apiGet(`/creators?${new URLSearchParams(params)}`),
  creator: (id) => apiGet(`/creators/${id}`),
  artworks: (params = {}) => apiGet(`/artworks?${new URLSearchParams(params)}`),
  artwork: (id) => apiGet(`/artworks/${id}`),
  artworkMedia: (id) => apiGet(`/artworks/${id}/media`),
  search: (params = {}) => apiGet(`/search?${new URLSearchParams(params)}`),
  plans: () => apiGet('/membership/plans'),
  login: (body) => apiPost('/auth/login', body),
  register: (body) => apiPost('/auth/register', body),
  me: () => apiGet('/auth/me'),
  updateMe: (body) => apiPatch('/auth/me', body),
  logout: () => apiPost('/auth/logout'),
  forgotPassword: (email) => apiPost('/auth/forgot-password', { email }),
  resetPassword: (body) => apiPost('/auth/reset-password', body),
  dashboard: () => apiGet('/me/dashboard'),
  subscriptions: () => apiGet('/subscriptions'),
  paymentHistory: () => apiGet('/payments/history'),
  createOrder: (body) => apiPost('/payments/create-order', body),
  verifyPayment: (body) => apiPost('/payments/verify', body),
  cancelSubscription: (creatorId) => apiDelete(`/subscriptions/${creatorId}`),
  cancelMembership: () => apiDelete('/membership'),
  like: (id) => apiPost(`/artworks/${id}/like`),
  unlike: (id) => apiDelete(`/artworks/${id}/like`),
  bookmark: (id) => apiPost(`/artworks/${id}/bookmark`),
  unbookmark: (id) => apiDelete(`/artworks/${id}/bookmark`),
  comments: (id) => apiGet(`/artworks/${id}/comments`),
  addComment: (id, body) => apiPost(`/artworks/${id}/comments`, body),
  deleteComment: (id) => apiDelete(`/comments/${id}`),
  follow: (id) => apiPost(`/creators/${id}/follow`),
  unfollow: (id) => apiDelete(`/creators/${id}/follow`),
  notifications: () => apiGet('/notifications'),
  markNotification: (id) => apiPatch(`/notifications/${id}`),
  markAllNotifications: () => apiPatch('/notifications/read-all'),
  saveHistory: (body) => apiPost('/history', body),
  playlists: () => apiGet('/playlists'),
  createPlaylist: (body) => apiPost('/playlists', body),
  chat: (message) => apiPost('/ai/chat', { message }),
  word: (word, poemText) => apiPost('/ai/word', { word, poemText }),
  translate: (text, targetLanguage) => apiPost('/ai/translate', { text, targetLanguage }),
  creatorDashboard: () => apiGet('/creator/dashboard'),
  creatorArtworks: () => apiGet('/creator/artworks'),
  createArtwork: (body) => apiPost('/creator/artworks', body),
  updateArtwork: (id, body) => apiPut(`/creator/artworks/${id}`, body),
  deleteArtwork: (id) => apiDelete(`/creator/artworks/${id}`),
  updateCreatorProfile: (body) => apiPatch('/creator/profile', body),
  creatorOnboarding: (body) => apiPost('/creator/onboarding', body),
  creatorSubscribers: () => apiGet('/creator/subscribers'),
  creatorEarnings: () => apiGet('/creator/earnings'),
  creatorPayouts: () => apiGet('/creator/payouts'),
  requestPayout: (amount_inr) => apiPost('/creator/payouts/request', { amount_inr }),
  adminOverview: () => apiGet('/admin/overview'),
  adminUsers: () => apiGet('/admin/users'),
  adminCreators: () => apiGet('/admin/creators'),
  adminArtworks: () => apiGet('/admin/artworks'),
  adminReports: () => apiGet('/admin/reports'),
  adminTransactions: () => apiGet('/admin/transactions'),
  adminSettings: () => apiGet('/admin/settings'),
}
