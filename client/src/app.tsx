import { useState } from 'react'
import { MyIngredientsPage } from './pages/my-ingredients'
import { RecipesPage } from './pages/recipes'
import { SuggestionsPage } from './pages/suggestions'

type Page = 'recipes' | 'ingredients' | 'suggestions'

const TABS: { page: Page; label: string }[] = [
  { page: 'recipes', label: 'Recipes' },
  { page: 'ingredients', label: 'My Ingredients' },
  { page: 'suggestions', label: 'Suggestions' },
]

export function App() {
  const [page, setPage] = useState<Page>('recipes')

  return (
    <main>
      <h1>Recipe Book</h1>
      <nav className="actions">
        {TABS.map((tab) => (
          <button
            key={tab.page}
            type="button"
            aria-current={page === tab.page ? 'page' : undefined}
            onClick={() => setPage(tab.page)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      {page === 'recipes' && <RecipesPage />}
      {page === 'ingredients' && <MyIngredientsPage />}
      {page === 'suggestions' && <SuggestionsPage />}
    </main>
  )
}
