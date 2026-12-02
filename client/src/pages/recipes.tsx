import { useEffect, useState } from 'react'
import { createRecipe, deleteRecipe, fetchRecipes, updateRecipe } from '../api/recipes'
import { RecipeDetail } from '../components/recipe-detail'
import { RecipeForm } from '../components/recipe-form'
import { RecipeList } from '../components/recipe-list'
import type { Recipe, RecipeInput } from '../types/recipe'

type View =
  | { mode: 'list' }
  | { mode: 'create' }
  | { mode: 'detail'; recipe: Recipe }
  | { mode: 'edit'; recipe: Recipe }

function toMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : 'Something went wrong'
}

export function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[] | null>(null)
  const [view, setView] = useState<View>({ mode: 'list' })
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchRecipes()
      .then((loaded) => {
        if (active) setRecipes(loaded)
      })
      .catch((cause: unknown) => {
        if (active) setError(toMessage(cause))
      })
    return () => {
      active = false
    }
  }, [])

  function show(next: View) {
    setError('')
    setView(next)
  }

  // The change is already saved here, so a failed refresh must not look like a failed save.
  async function showFreshList() {
    show({ mode: 'list' })
    try {
      setRecipes(await fetchRecipes())
    } catch (cause) {
      setError(`The change was saved, but the list could not be refreshed: ${toMessage(cause)}`)
    }
  }

  async function handleCreate(input: RecipeInput) {
    await createRecipe(input)
    await showFreshList()
  }

  async function handleUpdate(id: number, input: RecipeInput) {
    await updateRecipe(id, input)
    await showFreshList()
  }

  async function handleDelete(recipe: Recipe) {
    if (!window.confirm(`Delete "${recipe.name}"?`)) return
    try {
      await deleteRecipe(recipe.id)
    } catch (cause) {
      setError(toMessage(cause))
      return
    }
    await showFreshList()
  }

  function renderView() {
    switch (view.mode) {
      case 'create':
        return <RecipeForm onSave={handleCreate} onCancel={() => show({ mode: 'list' })} />
      case 'edit': {
        const { recipe } = view
        return (
          <RecipeForm
            recipe={recipe}
            onSave={(input) => handleUpdate(recipe.id, input)}
            onCancel={() => show({ mode: 'list' })}
          />
        )
      }
      case 'detail': {
        const { recipe } = view
        return (
          <RecipeDetail
            recipe={recipe}
            onBack={() => show({ mode: 'list' })}
            onEdit={() => show({ mode: 'edit', recipe })}
            onDelete={() => void handleDelete(recipe)}
          />
        )
      }
      case 'list':
        return (
          <>
            <h2>Recipes</h2>
            <button type="button" onClick={() => show({ mode: 'create' })}>New recipe</button>
            {recipes === null ? (
              error === '' && <p>Loading…</p>
            ) : (
              <RecipeList
                recipes={recipes}
                onView={(recipe) => show({ mode: 'detail', recipe })}
                onEdit={(recipe) => show({ mode: 'edit', recipe })}
                onDelete={(recipe) => void handleDelete(recipe)}
              />
            )}
          </>
        )
    }
  }

  return (
    <section>
      {error !== '' && <p className="error" role="alert">{error}</p>}
      {renderView()}
    </section>
  )
}
