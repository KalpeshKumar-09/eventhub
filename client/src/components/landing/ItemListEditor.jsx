import ImagePicker from '../ImagePicker'
import { Input, Textarea } from '../ui'

// Edits a list of items, e.g. speakers [{ name, role, photo }].
// `fields` describes the inputs for one item:
//   [{ key: 'name', label: 'Name' }, { key: 'photo', label: 'Photo', type: 'image' }]
export default function ItemListEditor({ items = [], fields, onChange, addLabel = '+ Add item' }) {
  function updateItem(index, key, value) {
    const copy = [...items]
    copy[index] = { ...copy[index], [key]: value }
    onChange(copy)
  }

  function removeItem(index) {
    onChange(items.filter((_, i) => i !== index))
  }

  function addItem() {
    onChange([...items, {}])
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          {fields.map((field) => (
            <div key={field.key}>
              <p className="mb-1 text-xs font-medium text-slate-600">{field.label}</p>
              {field.type === 'image' ? (
                <div className="w-24">
                  <ImagePicker square value={item[field.key] || ''} onChange={(url) => updateItem(index, field.key, url)} label="Image" />
                </div>
              ) : field.type === 'textarea' ? (
                <Textarea rows={2} value={item[field.key] || ''} onChange={(e) => updateItem(index, field.key, e.target.value)} />
              ) : (
                <Input value={item[field.key] || ''} onChange={(e) => updateItem(index, field.key, e.target.value)} />
              )}
            </div>
          ))}
          <button type="button" onClick={() => removeItem(index)} className="text-xs text-red-600">Remove</button>
        </div>
      ))}
      <button type="button" onClick={addItem} className="text-sm font-medium text-indigo-600">{addLabel}</button>
    </div>
  )
}
