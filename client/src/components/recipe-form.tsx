import { useRef, useState, type FormEvent } from 'react'
import type { IngredientInput, Recipe, RecipeInput } from '../types/recipe'

interface RecipeFormProps {
  recipe?: Recipe
  onSave: (input: RecipeInput) => Promise<void>
  onCancel: () => void
}

interface IngredientRow extends IngredientInput {
  key: number
}

function isOptionalWholeNumber(value: string): boolean {
  return /^\d*$/.test(value.trim())
}

function toNumberOrNull(value: string): number | null {
  return value.trim() === '' ? null : Number(value)
}

export function RecipeForm({ recipe, onSave, onCancel }: RecipeFormProps) {
  const [name, setName] = useState(recipe?.name ?? '')
  const [cookTime, setCookTime] = useState(String(recipe?.cookTimeMinutes ?? ''))
  const [servings, setServings] = useState(String(recipe?.servings ?? ''))
  const [steps, setSteps] = useState(recipe?.steps ?? '')
  const [rows, setRows] = useState<IngredientRow[]>(() =>
    (recipe?.ingredients ?? [{ name: '', amount: '' }]).map((ingredient, key) => ({
      key,
      name: ingredient.name,
      amount: ingredient.amount,
    })),
  )
  const nextKey = useRef(rows.length)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function changeRow(key: number, change: Partial<IngredientInput>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)))
  }

  function addRow() {
    const key = nextKey.current++
    setRows((current) => [...current, { key, name: '', amount: '' }])
  }

  function removeRow(key: number) {
    setRows((current) => current.filter((row) => row.key !== key))
  }

  // The server validates everything else and its message is shown below.
  function validate(): string {
    if (name.trim() === '') return 'Name is required'
    if (!isOptionalWholeNumber(cookTime)) return 'Cook time must be a positive whole number'
    if (!isOptionalWholeNumber(servings)) return 'Servings must be a positive whole number'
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
      await onSave({
        name,
        cookTimeMinutes: toNumberOrNull(cookTime),
        servings: toNumberOrNull(servings),
        steps,
        ingredients: rows.map((row) => ({ name: row.name, amount: row.amount })),
      })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the recipe')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2>{recipe ? 'Edit recipe' : 'New recipe'}</h2>
      <label>
        Name
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label>
        Cook time (minutes, optional)
        <input
          inputMode="numeric"
          value={cookTime}
          onChange={(event) => setCookTime(event.target.value)}
        />
      </label>
      <label>
        Servings (optional)
        <input
          inputMode="numeric"
          value={servings}
          onChange={(event) => setServings(event.target.value)}
        />
      </label>
      <fieldset>
        <legend>Ingredients</legend>
        {rows.map((row, index) => (
          <div key={row.key} className="ingredient-row">
            <label>
              Ingredient name {index + 1}
              <input
                value={row.name}
                onChange={(event) => changeRow(row.key, { name: event.target.value })}
              />
            </label>
            <label>
              Ingredient amount {index + 1}
              <input
                placeholder="optional"
                value={row.amount}
                onChange={(event) => changeRow(row.key, { amount: event.target.value })}
              />
            </label>
            <button
              type="button"
              aria-label={`Remove ingredient ${index + 1}`}
              onClick={() => removeRow(row.key)}
            >
              Remove
            </button>
          </div>
        ))}
        <button type="button" onClick={addRow}>Add ingredient</button>
      </fieldset>
      <label>
        Steps
        <textarea rows={6} value={steps} onChange={(event) => setSteps(event.target.value)} />
      </label>
      {error !== '' && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button type="submit" disabled={saving}>Save</button>
        <button type="button" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
    </form>
  )
}
