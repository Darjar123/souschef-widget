import React from 'react';
import { Monitor } from 'lucide-react';
import CookingWidget from '../widget/CookingWidget.jsx';
import { DEMO_RECIPE } from '../../utils/demoRecipe.js';

export default function PreviewPane({ config }) {
  return (
    <div className="space-y-4">
      {/* Preview header */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Monitor size={15} />
        <span>Live Preview — interacts with the demo recipe below</span>
      </div>

      {/* Simulated browser window */}
      <div className="rounded-2xl border border-white/10 overflow-hidden bg-gray-900 shadow-2xl">
        {/* Browser chrome */}
        <div className="flex items-center gap-2 px-4 py-3 bg-gray-800/80 border-b border-white/8">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/70" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
            <div className="w-3 h-3 rounded-full bg-green-500/70" />
          </div>
          <div className="flex-1 mx-3 bg-gray-700/60 rounded px-3 py-1 text-xs text-gray-500 font-mono">
            https://example-recipe-site.com/chocolate-chip-cookies
          </div>
        </div>

        {/* Mock recipe page */}
        <div className="relative p-8 min-h-[520px] bg-white overflow-y-auto">
          <MockRecipePage recipe={DEMO_RECIPE} />

          {/* Widget rendered in-page */}
          <CookingWidget config={config} recipe={DEMO_RECIPE} previewMode />
        </div>
      </div>

      <p className="text-xs text-gray-600 text-center">
        The widget reads the demo recipe above. Click the chef hat button to open it.
      </p>
    </div>
  );
}

function MockRecipePage({ recipe }) {
  return (
    <div className="max-w-xl font-serif text-gray-800">
      <p className="text-xs text-gray-400 font-sans mb-4 not-italic">
        Mock recipe page · SousChef widget is embedded here
      </p>
      <h1 className="text-3xl font-bold text-gray-900 mb-2">{recipe.name}</h1>
      <p className="text-gray-500 text-sm mb-4 font-sans">
        ⏱ {recipe.totalTime} &nbsp;|&nbsp; 🍽 Serves {recipe.servings}
      </p>
      <p className="text-gray-600 mb-6 text-sm leading-relaxed font-sans">{recipe.description}</p>

      <h2 className="text-lg font-bold text-gray-800 mb-3">Ingredients</h2>
      <ul className="space-y-1.5 mb-8">
        {recipe.ingredients.map((ing, i) => (
          <li key={i} className="text-sm text-gray-700 font-sans flex items-start gap-2">
            <span className="text-gray-400 mt-0.5">•</span>{ing}
          </li>
        ))}
      </ul>

      <h2 className="text-lg font-bold text-gray-800 mb-4">Instructions</h2>
      <ol className="space-y-5">
        {recipe.steps.map((step, i) => (
          <li key={i} className="flex gap-4">
            <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 font-sans">
              {i + 1}
            </span>
            <p className="text-sm text-gray-700 font-sans leading-relaxed">{step}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
