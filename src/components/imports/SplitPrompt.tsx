'use client';

import type { ImportedSplit } from '@/lib/ca-hub.api';
import { typeLabel } from '@/lib/ca-terms';
import { displayTicker } from '@/lib/market-scope';
import { Notice, checkbox, day } from './shared';

/**
 * Splits and bonuses other clients already have, for securities in this file.
 * Ticked when the file is dated before the ex-date, because its quantities
 * cannot have the split in them. A later file already does.
 */
export function SplitPrompt({ splits, ticked, disabled, onTick }: { splits: ImportedSplit[]; ticked: (s: ImportedSplit) => boolean; disabled: boolean; onTick: (id: string, on: boolean) => void }) {
  if (splits.length === 0) return null;
  return (
    <Notice tone={splits.some((s) => s.included === false) ? 'warning' : 'info'}>
      <ul className="space-y-2">
        {splits.map((s) => (
          <li key={s.id}>
            <label className="flex cursor-pointer items-start gap-2">
              <input type="checkbox" className={`${checkbox} mt-0.5`} checked={ticked(s)} disabled={disabled || s.included === true} onChange={(e) => onTick(s.id, e.target.checked)} />
              <span>
                <span className="font-medium">
                  Confirmed {s.ratioLabel} {typeLabel(s.actionType).toLowerCase()} exists for {displayTicker(s.symbol)} (Ex-Date: {day(s.exDate)}){s.included === true ? '.' : ' — apply now?'}
                </span>
                <span className="block text-ink-secondary">
                  {s.included === true
                    ? 'This file is dated on or after the ex-date, so its quantities already include it. Nothing more is needed.'
                    : 'This file is dated before the ex-date, so its quantities do not include it. It is applied right after the import.'}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </Notice>
  );
}
