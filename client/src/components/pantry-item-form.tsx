import { useState, type FormEvent } from 'react'
import type { PantryItem, PantryItemInput } from '../types/pantry-item'

interface PantryItemFormProps {
  item?: PantryItem
  onSave: (input: PantryItemInput) => Promise<void>
  onCancel?: () => void
}

export function PantryItemForm({ item, onSave, onCancel }: PantryItemFormProps) {
  const [name, setName] = useState(item?.name ?? '')
  // <input type="date"> gives "" or YYYY-MM-DD, the same format the API expects.
  const [expiresOn, setExpiresOn] = useState(item?.expiresOn ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // The server checks the same rules and its message is shown below.
  function validate(): string {
    if (name.trim() === '') return 'Name is required'
    if (expiresOn === '') return 'Expiry date is required'
    return ''
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const message = validate()
    setError(message)
    if (message !== '') return

    setSaving(true)
    try {
      await onSave({ name, expiresOn })
      if (!item) {
        setName('')
        setExpiresOn('')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the ingredient')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="pantry-form" onSubmit={handleSubmit} noValidate>
      <div className="pantry-fields">
        <label>
          Name
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          Expiry date
          <input type="date" value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} />
        </label>
      </div>
      {error !== '' && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button type="submit" disabled={saving}>{item ? 'Save' : 'Add ingredient'}</button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={saving}>Cancel</button>
        )}
      </div>
    </form>
  )
}
