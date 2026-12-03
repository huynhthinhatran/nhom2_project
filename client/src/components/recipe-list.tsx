import type { Recipe } from '../types/recipe'

interface RecipeListProps {
  recipes: Recipe[]
  onView: (recipe: Recipe) => void
  onEdit: (recipe: Recipe) => void
  onDelete: (recipe: Recipe) => void
}

export function RecipeList({ recipes, onView, onEdit, onDelete }: RecipeListProps) {
  if (recipes.length === 0) return <p>No recipes yet.</p>

  return (
    <ul className="recipe-list">
      {recipes.map((recipe) => (
        <li key={recipe.id}>
          <span className="recipe-name">{recipe.name}</span>
          {recipe.isStarter && <span className="starter-badge">Starter</span>}
          <button type="button" onClick={() => onView(recipe)}>View</button>
          {!recipe.isStarter && (
            <>
              <button type="button" onClick={() => onEdit(recipe)}>Edit</button>
              <button type="button" onClick={() => onDelete(recipe)}>Delete</button>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}
