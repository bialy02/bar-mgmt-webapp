import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      const isLoginPage = window.location.pathname === '/login'
      const isAuthMe = err.config?.url?.includes('/auth/me')
      if (!isLoginPage && !isAuthMe) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export default api

