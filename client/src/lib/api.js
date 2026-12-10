import axios from 'axios'

// One axios instance for the whole app. Adds the login token to every request.
const api = axios.create({ baseURL: (import.meta.env.VITE_API_URL || '') + '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  // Don't overwrite a token that was set on purpose (the admin panel sends its own)
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Turn any axios error into a readable message.
export function errorMessage(err) {
  return err?.response?.data?.message || err?.message || 'Something went wrong'
}
export function fieldErrors(err) {
  return err?.response?.data?.errors || {}
}

// Upload one image and get back its URL.
export async function uploadImage(file) {
  const form = new FormData()
  form.append('image', file)
  const { data } = await api.post('/uploads', form)
  return data.url
}

export default api
