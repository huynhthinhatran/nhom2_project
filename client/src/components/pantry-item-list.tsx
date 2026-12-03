import type { PantryItem, PantryItemInput } from '../types/pantry-item'
import { formatDate } from '../utils/format-date'
import { PantryItemForm } from './pantry-item-form'

interface PantryItemListProps {
  items: PantryItem[]
  editingId: number | null
  onEdit: (item: PantryItem) => void
  onCancelEdit: () => void
  onSave: (id: number, input: PantryItemInput) => Promise<void>
  onDelete: (item: PantryItem) => void
}

export function PantryItemList(props: PantryItemListProps) {
  const { items, editingId, onEdit, onCancelEdit, onSave, onDelete } = props
  if (items.length === 0) return <p>No ingredients yet.</p>

  return (
    <ul className="pantry-list">
      {items.map((item) =>
        item.id === editingId ? (
          <li key={item.id}>
            <PantryItemForm
              item={item}
              onSave={(input) => onSave(item.id, input)}
              onCancel={onCancelEdit}
            />
          </li>
        ) : (
          <li key={item.id}>
            <span className="pantry-name">{item.name}</span>
            <span>Expires {formatDate(item.expiresOn)}</span>
            <button type="button" onClick={() => onEdit(item)}>Edit</button>
            <button type="button" onClick={() => onDelete(item)}>Delete</button>
          </li>
        ),
      )}
    </ul>
  )
}
