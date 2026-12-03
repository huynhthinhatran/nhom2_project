import { useEffect, useState } from 'react'
import {
  createPantryItem,
  deletePantryItem,
  fetchPantryItems,
  updatePantryItem,
} from '../api/pantry-items'
import { PantryItemForm } from '../components/pantry-item-form'
import { PantryItemList } from '../components/pantry-item-list'
import type { PantryItem, PantryItemInput } from '../types/pantry-item'

function toMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : 'Something went wrong'
}

export function MyIngredientsPage() {
  const [items, setItems] = useState<PantryItem[] | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchPantryItems()
      .then((loaded) => {
        if (active) setItems(loaded)
      })
      .catch((cause: unknown) => {
        if (active) setError(toMessage(cause))
      })
    return () => {
      active = false
    }
  }, [])

  // The change is already saved here, so a failed refresh must not look like a failed save.
  async function refresh() {
    setError('')
    try {
      setItems(await fetchPantryItems())
    } catch (cause) {
      setError(`The change was saved, but the list could not be refreshed: ${toMessage(cause)}`)
    }
  }

  async function handleCreate(input: PantryItemInput) {
    await createPantryItem(input)
    await refresh()
  }

  async function handleUpdate(id: number, input: PantryItemInput) {
    await updatePantryItem(id, input)
    setEditingId(null)
    await refresh()
  }

  async function handleDelete(item: PantryItem) {
    if (!window.confirm(`Delete "${item.name}"?`)) return
    try {
      await deletePantryItem(item.id)
    } catch (cause) {
      setError(toMessage(cause))
      return
    }
    if (editingId === item.id) setEditingId(null)
    await refresh()
  }

  return (
    <section>
      <h2>My Ingredients</h2>
      {error !== '' && <p className="error" role="alert">{error}</p>}
      <PantryItemForm onSave={handleCreate} />
      {items === null ? (
        error === '' && <p>Loading…</p>
      ) : (
        <PantryItemList
          items={items}
          editingId={editingId}
          onEdit={(item) => setEditingId(item.id)}
          onCancelEdit={() => setEditingId(null)}
          onSave={handleUpdate}
          onDelete={(item) => void handleDelete(item)}
        />
      )}
    </section>
  )
}
