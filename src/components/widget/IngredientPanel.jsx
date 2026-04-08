import React, { useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import clsx from 'clsx';

export default function IngredientPanel({ ingredients, primaryColor, isDark }) {
  const [checked, setChecked] = useState(new Set());

  const toggle = (i) => {
    setChecked((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  };

  const textColor = isDark ? 'text-gray-300' : 'text-gray-700';
  const borderColor = isDark ? 'border-white/5' : 'border-gray-100';
  const mutedColor = isDark ? 'text-gray-500' : 'text-gray-400';
  const bgHover = isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50';

  if (!ingredients.length) {
    return (
      <div className="p-6 text-center">
        <p className={clsx('text-sm', mutedColor)}>No ingredients found.</p>
      </div>
    );
  }

  const doneCount = checked.size;

  return (
    <div>
      {/* Counter */}
      <div className="px-4 pt-3 pb-2 flex items-center justify-between">
        <p className={clsx('text-xs font-semibold uppercase tracking-wide', mutedColor)}>
          {ingredients.length} Ingredients
        </p>
        {doneCount > 0 && (
          <button
            onClick={() => setChecked(new Set())}
            className={clsx('text-xs', mutedColor, 'hover:text-red-400 transition-colors')}
          >
            Clear {doneCount} checked
          </button>
        )}
      </div>

      {/* List */}
      <ul>
        {ingredients.map((ing, i) => {
          const done = checked.has(i);
          return (
            <li key={i}>
              <button
                onClick={() => toggle(i)}
                className={clsx(
                  'w-full flex items-start gap-3 px-4 py-3 border-t text-left text-sm transition-colors',
                  borderColor, bgHover
                )}
              >
                {done ? (
                  <CheckCircle2
                    size={18}
                    className="shrink-0 mt-0.5"
                    style={{ color: primaryColor }}
                  />
                ) : (
                  <Circle
                    size={18}
                    className={clsx('shrink-0 mt-0.5', mutedColor)}
                  />
                )}
                <span
                  className={clsx(
                    'leading-relaxed transition-all',
                    done ? `${mutedColor} line-through` : textColor
                  )}
                >
                  {ing}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Progress */}
      {doneCount > 0 && (
        <div className="px-4 py-3">
          <div className={clsx('h-1.5 rounded-full', isDark ? 'bg-white/10' : 'bg-gray-100')}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${(doneCount / ingredients.length) * 100}%`, backgroundColor: primaryColor }}
            />
          </div>
          <p className={clsx('text-xs mt-1.5', mutedColor)}>
            {doneCount} of {ingredients.length} gathered
          </p>
        </div>
      )}
    </div>
  );
}
