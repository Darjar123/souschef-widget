/**
 * Standalone embeddable widget entry point.
 *
 * When built with `npm run build:widget`, this becomes a self-contained IIFE
 * bundle that recipe sites embed with a single <script> tag.
 *
 * Configuration is read from the script element's data-* attributes:
 *
 *   <script
 *     src="cooking-assistant-widget.js"
 *     data-proxy-url="https://your-site.com/api/claude"
 *     data-position="bottom-right"
 *     data-color="#f97316"
 *     data-theme="dark"
 *     data-language="en-US"
 *     data-speech-rate="0.9"
 *     data-speech-pitch="1.0"
 *     data-auto-detect="true"
 *   ></script>
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import CookingWidget from '../src/components/widget/CookingWidget.jsx';
import { parseRecipeFromDOM } from '../src/utils/recipeParser.js';

// ─── Read config from the <script> data-* attributes ─────────────────────────

function getConfig() {
  const script =
    document.currentScript ||
    document.querySelector('script[src*="cooking-assistant-widget"]');

  const d = (attr, fallback) =>
    script?.dataset[attr] !== undefined ? script.dataset[attr] : fallback;

  return {
    proxyUrl:    d('proxyUrl', ''),
    position:    d('position', 'bottom-right'),
    primaryColor: d('color', '#f97316'),
    theme:       d('theme', 'dark'),
    language:    d('language', 'en-US'),
    speechRate:  parseFloat(d('speechRate', '0.9')),
    speechPitch: parseFloat(d('speechPitch', '1.0')),
    autoDetect:  d('autoDetect', 'true') !== 'false',
  };
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────

function init() {
  const config = getConfig();

  // Parse the recipe from the host page.
  const recipe = config.autoDetect ? parseRecipeFromDOM() : null;

  // Create a mount point that won't conflict with the host page's styles.
  const host = document.createElement('div');
  host.id = 'souschef-widget-root';
  host.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;';
  document.body.appendChild(host);

  const root = createRoot(host);
  root.render(
    <React.StrictMode>
      <CookingWidget config={config} recipe={recipe} />
    </React.StrictMode>
  );

  // Public API so host pages can control the widget programmatically.
  window.SousChef = {
    /** Force a reload/re-parse of the recipe. */
    load(customRecipe) {
      const r = customRecipe || parseRecipeFromDOM();
      root.render(
        <React.StrictMode>
          <CookingWidget config={config} recipe={r} />
        </React.StrictMode>
      );
    },
    /** Destroy and remove the widget. */
    destroy() {
      root.unmount();
      host.remove();
    },
  };
}

// Run after the DOM is ready.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
