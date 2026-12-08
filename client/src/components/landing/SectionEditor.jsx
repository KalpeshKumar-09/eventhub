import ImagePicker from '../ImagePicker'
import { Field, Input, Textarea } from '../ui'
import ItemListEditor from './ItemListEditor'

// The inputs shown when a section is opened in the builder.
// `data` is the section's content, `setData(newData)` saves changes.
export default function SectionEditor({ type, data, setData }) {
  // Update one key of data: update('text', 'Hello')
  const update = (key, value) => setData({ ...data, [key]: value })

  if (type === 'about') {
    return (
      <Field label="Text">
        <Textarea rows={6} value={data.text || ''} onChange={(e) => update('text', e.target.value)} />
      </Field>
    )
  }

  if (type === 'venue') {
    return (
      <div className="space-y-3">
        <Field label="Venue details">
          <Textarea value={data.text || ''} onChange={(e) => update('text', e.target.value)} />
        </Field>
        <Field label="Google Maps link">
          <Input value={data.mapUrl || ''} onChange={(e) => update('mapUrl', e.target.value)} />
        </Field>
      </div>
    )
  }

  if (type === 'contact') {
    return (
      <div className="space-y-3">
        <Field label="Email"><Input value={data.email || ''} onChange={(e) => update('email', e.target.value)} /></Field>
        <Field label="Phone"><Input value={data.phone || ''} onChange={(e) => update('phone', e.target.value)} /></Field>
      </div>
    )
  }

  if (type === 'gallery') {
    const images = data.images || []
    return (
      <div className="grid grid-cols-3 gap-2">
        {images.map((url, i) => (
          <ImagePicker key={url} square value={url} onChange={() => update('images', images.filter((_, j) => j !== i))} />
        ))}
        <ImagePicker square value="" label="+ Add" onChange={(url) => update('images', [...images, url])} />
      </div>
    )
  }

  // List sections: each has different inputs per item.
  const listFields = {
    schedule: [
      { key: 'time', label: 'Time (e.g. 10:00 AM)' },
      { key: 'title', label: 'Title' },
      { key: 'description', label: 'Description', type: 'textarea' },
    ],
    speakers: [
      { key: 'name', label: 'Name' },
      { key: 'role', label: 'Role / company' },
      { key: 'photo', label: 'Photo', type: 'image' },
    ],
    sponsors: [
      { key: 'name', label: 'Name' },
      { key: 'url', label: 'Website' },
      { key: 'logo', label: 'Logo', type: 'image' },
    ],
    faqs: [
      { key: 'question', label: 'Question' },
      { key: 'answer', label: 'Answer', type: 'textarea' },
    ],
  }

  return <ItemListEditor items={data.items} fields={listFields[type]} onChange={(items) => update('items', items)} />
}
