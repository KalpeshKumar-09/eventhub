import { useState } from 'react'
import { uploadImage, errorMessage } from '../lib/api'

// Choose an image -> upload it -> show a preview.
// value = current image URL, onChange(url) is called after upload.
export default function ImagePicker({ value, onChange, label = 'Upload image', square = false }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const boxClass = square ? 'aspect-square' : 'aspect-video'

  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setError('')
    setUploading(true)
    try {
      const url = await uploadImage(file)
      onChange(url)
    } catch (err) {
      setError(errorMessage(err))
    }
    setUploading(false)
  }

  return (
    <div>
      {value ? (
        <div className={`relative overflow-hidden rounded-lg border border-slate-200 ${boxClass}`}>
          <img src={value} alt="" className="h-full w-full object-cover" />
          <button type="button" onClick={() => onChange('')} className="absolute right-2 top-2 rounded bg-white px-2 py-1 text-xs shadow">
            Remove
          </button>
        </div>
      ) : (
        <label className={`flex cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-sm text-slate-500 hover:border-indigo-400 ${boxClass}`}>
          {uploading ? 'Uploading...' : label}
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </label>
      )}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
