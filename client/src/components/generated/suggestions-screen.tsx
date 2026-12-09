'use client'

import { useState } from 'react'
import { ArrowRight, Check, ChefHat, Clock3, CookingPot, Leaf, Plus, Users } from 'lucide-react'
import { pantryIngredients, recipes } from '@/lib/recipe-data'

type Tab = 'Recipes' | 'My Ingredients' | 'Suggestions'

function Navigation({ activeTab, onChange, mobile = false }: { activeTab: Tab; onChange: (tab: Tab) => void; mobile?: boolean }) {
  const tabs: Tab[] = ['Recipes', 'My Ingredients', 'Suggestions']
  return (
    <nav aria-label="Main navigation" className={mobile ? 'grid grid-cols-3 border-b border-border' : 'flex flex-col gap-1'} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          aria-selected={activeTab === tab}
          onClick={() => onChange(tab)}
          className={mobile
            ? `relative px-1 pb-3 pt-1 text-center text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${activeTab === tab ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`
            : `flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${activeTab === tab ? 'bg-secondary text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
        >
          {!mobile && <span className="size-1.5 rounded-full bg-current opacity-50" aria-hidden="true" />}
          {tab}
          {mobile && activeTab === tab && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary" />}
        </button>
      ))}
    </nav>
  )
}

function StatusBanner({ status, missingIngredient }: { status: 'ready' | 'missing' | 'expired'; missingIngredient?: string }) {
  const ready = status === 'ready'
  const expired = status === 'expired'
  return (
    <div className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${ready ? 'bg-secondary text-secondary-foreground' : expired ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
      {ready ? <Check aria-hidden="true" className="size-4 shrink-0" /> : <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${expired ? 'bg-primary' : 'bg-muted-foreground/60'}`} />}
      <span>{ready ? 'You have everything' : `Missing: ${missingIngredient}${expired ? ' (expired)' : ''}`}</span>
    </div>
  )
}

function RecipeCard({ recipe }: { recipe: (typeof recipes)[number] }) {
  const soonestExpiry = recipe.ingredients
    .map((ingredient) => ({ ...ingredient, timestamp: ingredient.expires.split('/').reverse().join('') }))
    .sort((first, second) => first.timestamp.localeCompare(second.timestamp))[0]

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-4 transition-shadow hover:shadow-md sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">{recipe.category}</span>
        {soonestExpiry && (
          <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
            <Clock3 aria-hidden="true" className="size-3.5" /> Expires {soonestExpiry.expires}
          </span>
        )}
      </div>
      <h3 className="text-[17px] font-semibold tracking-tight text-foreground">{recipe.name}</h3>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" className="size-4" />{recipe.minutes} min</span>
        <span className="inline-flex items-center gap-1.5"><Users aria-hidden="true" className="size-4" />{recipe.servings} servings</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {recipe.ingredients.map((ingredient) => (
          <span key={ingredient.name} className="rounded-md border border-border bg-background px-2 py-1 text-xs text-muted-foreground">
            {ingredient.name} · {ingredient.expires}
          </span>
        ))}
      </div>
      <div className="mt-5">
        <StatusBanner status={recipe.status} missingIngredient={recipe.missingIngredient} />
      </div>
    </article>
  )
}

function PantryList() {
  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div><p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-primary">Your kitchen shelf</p><h1 className="text-2xl font-semibold tracking-tight">My Ingredients</h1><p className="mt-1 text-sm text-muted-foreground">Use these first, so nothing goes to waste.</p></div>
        <button type="button" aria-label="Add ingredient" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><Plus aria-hidden="true" className="size-4" /></button>
      </div>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
        {[...pantryIngredients].sort((a, b) => a.daysLeft - b.daysLeft).map((ingredient, index) => (
          <li key={ingredient.name} className="flex items-center justify-between gap-4 py-4">
            <div className="flex min-w-0 items-center gap-3"><span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${index === 0 ? 'bg-accent text-accent-foreground' : 'bg-secondary text-primary'}`}><Leaf aria-hidden="true" className="size-4" /></span><div className="min-w-0"><p className="text-sm font-medium">{ingredient.name}</p><p className="text-xs text-muted-foreground">{ingredient.amount}</p></div></div>
            <div className="text-right"><p className={`text-xs font-semibold ${index === 0 ? 'text-accent-foreground' : 'text-muted-foreground'}`}>{index === 0 ? 'Use soon' : 'Expires'}</p><p className="mt-0.5 text-xs text-muted-foreground">{ingredient.expires}</p></div>
          </li>
        ))}
      </ul>
    </>
  )
}

export function SuggestionsScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('Suggestions')
  const readyRecipes = recipes.filter((recipe) => recipe.status === 'ready')
  const missingRecipes = recipes.filter((recipe) => recipe.status !== 'ready')

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto min-h-screen w-full max-w-7xl bg-card lg:my-8 lg:min-h-[calc(100vh-4rem)] lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:rounded-2xl lg:border lg:border-border lg:shadow-sm">
        <aside className="hidden border-r border-border px-5 py-7 lg:flex lg:flex-col">
          <a href="#main-content" className="mb-10 flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><CookingPot aria-hidden="true" className="size-5" /></span>
            <span><span className="block text-sm font-semibold tracking-tight">Recipe Book</span><span className="block text-xs text-muted-foreground">Cook with what you have</span></span>
          </a>
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Your kitchen</p>
          <Navigation activeTab={activeTab} onChange={setActiveTab} />
          <div className="mt-auto rounded-2xl bg-secondary/70 p-4">
            <span className="mb-3 flex size-9 items-center justify-center rounded-full bg-card text-primary"><ChefHat aria-hidden="true" className="size-[18px]" /></span>
            <p className="text-sm font-medium">A little inspiration</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Good food starts with what&apos;s already in your kitchen.</p>
          </div>
        </aside>

        <div id="main-content" className="min-w-0">
          <header className="px-5 pt-5 lg:hidden">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"><CookingPot aria-hidden="true" className="size-[18px]" /></span>
              <div><p className="text-sm font-semibold tracking-tight">Recipe Book</p><p className="text-xs text-muted-foreground">A little inspiration for today</p></div>
              <span className="ml-auto flex size-9 items-center justify-center rounded-full bg-secondary text-primary" aria-label="Your kitchen"><ChefHat aria-hidden="true" className="size-[18px]" /></span>
            </div>
            <Navigation activeTab={activeTab} onChange={setActiveTab} mobile />
          </header>

          <section className="px-5 pb-10 pt-7 sm:px-8 sm:pt-8 lg:px-9 lg:pt-9" role="tabpanel" aria-label={activeTab}>
            {activeTab === 'Suggestions' && (
              <>
                <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div><div className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-primary"><Leaf aria-hidden="true" className="size-3.5" /> What can I cook?</div><h1 className="text-balance text-[26px] font-semibold leading-tight tracking-[-0.035em] text-foreground sm:text-3xl">Make something good with what you have.</h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Your freshest ingredients, turned into dinner.</p></div>
                  <button type="button" onClick={() => setActiveTab('My Ingredients')} className="inline-flex w-fit items-center gap-2 rounded-full bg-secondary px-3.5 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><span>3 ingredients in your pantry</span><ArrowRight aria-hidden="true" className="size-4" /></button>
                </div>

                {recipes.length === 0 ? (
                  <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-5 py-12 text-center"><span className="mb-3 flex size-11 items-center justify-center rounded-full bg-secondary text-primary"><CookingPot aria-hidden="true" className="size-5" /></span><p className="text-sm font-semibold">No recipe matches your ingredients yet</p><p className="mt-1 text-sm text-muted-foreground">Add a few things to your pantry and check again.</p></div>
                ) : (
                  <div className="flex flex-col gap-8">
                    <section aria-labelledby="ready-heading">
                      <div className="mb-3 flex items-center justify-between"><div><h2 id="ready-heading" className="text-base font-semibold text-foreground">You have everything</h2><p className="mt-0.5 text-sm text-muted-foreground">Ready to cook right now</p></div><span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">{readyRecipes.length}</span></div>
                      {readyRecipes.length > 0 ? <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{readyRecipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}</div> : <p className="rounded-xl border border-border px-4 py-5 text-sm text-muted-foreground">Nothing ready just yet.</p>}
                    </section>
                    <section aria-labelledby="almost-heading">
                      <div className="mb-3 flex items-center justify-between"><div><h2 id="almost-heading" className="text-base font-semibold text-foreground">Almost there</h2><p className="mt-0.5 text-sm text-muted-foreground">Just one ingredient missing</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">{missingRecipes.length}</span></div>
                      {missingRecipes.length > 0 ? <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{missingRecipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}</div> : <p className="rounded-xl border border-border px-4 py-5 text-sm text-muted-foreground">You&apos;re all set. Every dish is ready.</p>}
                    </section>
                  </div>
                )}
                <p className="mt-7 text-center text-xs text-muted-foreground">Recipes featuring ingredients that expire soon appear first.</p>
              </>
            )}

            {activeTab === 'Recipes' && (
              <><div className="mb-6"><p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-primary">Your collection</p><h1 className="text-2xl font-semibold tracking-tight">Recipes</h1><p className="mt-1 text-sm text-muted-foreground">Simple ideas for your everyday table.</p></div><div className="grid grid-cols-1 gap-3 md:grid-cols-2">{recipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}</div></>
            )}

            {activeTab === 'My Ingredients' && <PantryList />}
          </section>
          <footer className="border-t border-border px-5 py-4 text-center text-xs text-muted-foreground sm:px-8">Cook a little, feel at home.</footer>
        </div>
      </div>
    </main>
  )
}
