import { useState } from 'react'
import { uploadImage, errorMessage } from '../lib/api'
import { Spinner } from './ui'

// Picks an image, uploads it right away, and shows a preview.
// For the signup logo (before login) pass `deferred`: the File is returned
// instead of uploaded.
export default function ImagePicker({ value, onChange, label = 'Upload image', aspect = 'aspect-video', deferred }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [localPreview, setLocalPreview] = useState('')
  const preview = deferred ? localPreview : value

  async function handleFile(file) {
    if (!file) return
    setError('')
    if (!file.type.startsWith('image/')) return setError('Please choose an image file')
    if (file.size > 5 * 1024 * 1024) return setError('Image must be under 5 MB')
    if (deferred) {
      setLocalPreview(URL.createObjectURL(file))
      return onChange(file)
    }
    setBusy(true)
    try {
      onChange(await uploadImage(file))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const clear = () => {
    setLocalPreview('')
    onChange(deferred ? null : '')
  }

  return (
    <div>
      {preview ? (
        <div className={`relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100 ${aspect}`}>
          <img src={preview} alt="" className="h-full w-full object-cover" />
          <button type="button" onClick={clear} className="absolute right-2 top-2 rounded bg-white/90 px-2 py-1 text-xs shadow">
            Remove
          </button>
        </div>
      ) : (
        <label className={`flex cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 hover:border-indigo-400 ${aspect}`}>
          {busy ? <Spinner small /> : label}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
        </label>
      )}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
