/**
 * Extracts recipe data from the page DOM.
 *
 * Priority order:
 * 1. Schema.org Recipe JSON-LD  (most reliable)
 * 2. Microdata schema markup
 * 3. WP Recipe Maker classes
 * 4. Tasty Recipes classes
 * 5. Generic ordered-list heuristic
 */

export function parseRecipeFromDOM() {
  return (
    parseJsonLd() ||
    parseWpRecipeMaker() ||
    parseTastyRecipes() ||
    parseGenericOrderedList()
  );
}

// ─── Schema.org JSON-LD ───────────────────────────────────────────────────────

function parseJsonLd() {
  const scripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    try {
      const data = JSON.parse(script.textContent);
      const recipe = findRecipeNode(data);
      if (recipe) return normaliseSchemaRecipe(recipe);
    } catch {
      // continue
    }
  }
  return null;
}

function findRecipeNode(node) {
  if (!node) return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findRecipeNode(item);
      if (found) return found;
    }
    return null;
  }
  if (typeof node === 'object') {
    const type = node['@type'];
    if (type === 'Recipe' || (Array.isArray(type) && type.includes('Recipe'))) {
      return node;
    }
    if (node['@graph']) return findRecipeNode(node['@graph']);
  }
  return null;
}

function normaliseSchemaRecipe(r) {
  return {
    name: r.name || 'Recipe',
    description: r.description || '',
    totalTime: formatDuration(r.totalTime || r.cookTime),
    servings: r.recipeYield || '',
    ingredients: (r.recipeIngredient || []).map(String),
    steps: extractSteps(r.recipeInstructions),
  };
}

function extractSteps(instructions) {
  if (!instructions) return [];
  if (typeof instructions === 'string') return [instructions];
  if (Array.isArray(instructions)) {
    return instructions.flatMap((item) => {
      if (typeof item === 'string') return [item];
      if (item['@type'] === 'HowToStep') return [item.text || item.name || ''];
      if (item['@type'] === 'HowToSection') return extractSteps(item.itemListElement);
      return [];
    }).filter(Boolean);
  }
  return [];
}

function formatDuration(iso) {
  if (!iso) return '';
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return iso;
  const [, h, m, s] = match;
  const parts = [];
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (s) parts.push(`${s}s`);
  return parts.join(' ');
}

// ─── WP Recipe Maker ──────────────────────────────────────────────────────────

function parseWpRecipeMaker() {
  const container = document.querySelector('.wprm-recipe-container');
  if (!container) return null;

  const name = container.querySelector('.wprm-recipe-name')?.textContent?.trim() || 'Recipe';
  const ingredients = [...container.querySelectorAll('.wprm-recipe-ingredient')]
    .map((el) => el.textContent.trim())
    .filter(Boolean);
  const steps = [...container.querySelectorAll('.wprm-recipe-instruction-text')]
    .map((el) => el.textContent.trim())
    .filter(Boolean);

  if (!steps.length) return null;
  return { name, description: '', totalTime: '', servings: '', ingredients, steps };
}

// ─── Tasty Recipes ────────────────────────────────────────────────────────────

function parseTastyRecipes() {
  const container = document.querySelector('.tasty-recipes');
  if (!container) return null;

  const name = container.querySelector('.tasty-recipes-title')?.textContent?.trim() || 'Recipe';
  const ingredients = [...container.querySelectorAll('.tasty-recipes-ingredients li')]
    .map((el) => el.textContent.trim())
    .filter(Boolean);
  const steps = [...container.querySelectorAll('.tasty-recipes-instructions li, .tasty-recipes-instructions p')]
    .map((el) => el.textContent.trim())
    .filter(Boolean);

  if (!steps.length) return null;
  return { name, description: '', totalTime: '', servings: '', ingredients, steps };
}

// ─── Generic fallback ─────────────────────────────────────────────────────────

function parseGenericOrderedList() {
  const headings = document.querySelectorAll('h1, h2, h3');
  let instructionHeading = null;
  for (const h of headings) {
    if (/instruction|direction|method|step|how to/i.test(h.textContent)) {
      instructionHeading = h;
      break;
    }
  }

  const list = instructionHeading
    ? instructionHeading.nextElementSibling
    : document.querySelector('ol');

  if (!list || list.tagName !== 'OL') return null;
  const steps = [...list.querySelectorAll('li')]
    .map((li) => li.textContent.trim())
    .filter(Boolean);
  if (steps.length < 2) return null;

  const pageTitle = document.querySelector('h1')?.textContent?.trim() || 'Recipe';
  return { name: pageTitle, description: '', totalTime: '', servings: '', ingredients: [], steps };
}
