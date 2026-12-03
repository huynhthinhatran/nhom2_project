import type { Recipe } from '../types/recipe'

interface RecipeDetailProps {
  recipe: Recipe
  onBack: () => void
  onEdit: () => void
  onDelete: () => void
}

export function RecipeDetail({ recipe, onBack, onEdit, onDelete }: RecipeDetailProps) {
  return (
    <article>
      <h2 className="pre-wrap">{recipe.name}</h2>
      {recipe.isStarter && <p className="starter-badge">Starter recipe – read-only</p>}
      {recipe.cookTimeMinutes !== null && <p>Cook time: {recipe.cookTimeMinutes} minutes</p>}
      {recipe.servings !== null && <p>Servings: {recipe.servings}</p>}
      <h3>Ingredients</h3>
      <ul>
        {recipe.ingredients.map((ingredient) => (
          <li key={ingredient.id} className="pre-wrap">
            {ingredient.name}
            {ingredient.amount !== '' && <> – {ingredient.amount}</>}
          </li>
        ))}
      </ul>
      <h3>Steps</h3>
      <p className="pre-wrap">{recipe.steps}</p>
      <div className="actions">
        <button type="button" onClick={onBack}>Back</button>
        {!recipe.isStarter && (
          <>
            <button type="button" onClick={onEdit}>Edit</button>
            <button type="button" onClick={onDelete}>Delete</button>
          </>
        )}
      </div>
    </article>
  )
}
