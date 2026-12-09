import { useState } from 'react'
import { MyIngredientsPage } from './pages/my-ingredients'
import { RecipesPage } from './pages/recipes'
import { SuggestionsPage } from './pages/suggestions'

type Page = 'recipes' | 'ingredients' | 'suggestions'

export function App() {
  const [page, setPage] = useState<Page>('recipes')

  return (
    <main>
      <h1>Recipe Book</h1>
      <nav className="actions" aria-label="Main">
        <button
          type="button"
          aria-current={page === 'recipes' ? 'page' : undefined}
          onClick={() => setPage('recipes')}
        >
          Recipes
        </button>
        <button
          type="button"
          aria-current={page === 'ingredients' ? 'page' : undefined}
          onClick={() => setPage('ingredients')}
        >
          My Ingredients
        </button>
        <button
          type="button"
          aria-current={page === 'suggestions' ? 'page' : undefined}
          onClick={() => setPage('suggestions')}
        >
          Suggestions
        </button>
      </nav>
      {page === 'recipes' && <RecipesPage />}
      {page === 'ingredients' && <MyIngredientsPage />}
      {page === 'suggestions' && <SuggestionsPage />}
    </main>
  )
}
