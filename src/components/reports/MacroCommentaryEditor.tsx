'use client';

import { useId, useState } from 'react';
import { AlertTriangle, ChevronDown, Globe2, Newspaper, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Badge, Button, Input, Select, Skeleton, Textarea } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';
import { MAX_BODY, MAX_HIGHLIGHTS, MAX_TITLE, sameMacro } from '@/lib/macroCommentary';
import type { MacroEdit, MacroFormat, MacroHighlight, MacroPreview, MacroSentiment } from '@/lib/review-pack.api';

const FORMATS: Array<{ value: MacroFormat; label: string }> = [
  { value: 'bullets', label: 'Bullets' },
  { value: 'paragraph', label: 'Paragraph' },
];

const SENTIMENTS: Array<{ value: MacroSentiment; label: string }> = [
  { value: 'positive', label: 'Positive' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'negative', label: 'Negative' },
];

/**
 * The Market & Macro section of a review pack, open for editing before the pack
 * is generated and after.
 *
 * It opens on a saved note for the period, else on a draft written from
 * measured market closes. News headlines are listed as leads only: one enters
 * the text when the advisor adds it, never on its own.
 */
export function MacroCommentaryEditor({
  value,
  preview,
  loading,
  error,
  onRetry,
  onChange,
  edited,
  saveForAll,
  onSaveForAll,
  disabled,
}: {
  value: MacroEdit | null;
  preview: MacroPreview | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onChange: (next: MacroEdit) => void;
  /** Whether the text differs from what it opened on, or from what the pack holds. */
  edited: boolean;
  saveForAll: boolean;
  onSaveForAll: (next: boolean) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(true);
  const bodyId = useId();

  const setPoint = (i: number, patch: Partial<MacroHighlight>) =>
    value && onChange({ ...value, highlights: value.highlights.map((h, n) => (n === i ? { ...h, ...patch } : h)) });
  const addPoint = (body = '') =>
    value && onChange({ ...value, highlights: [...value.highlights, { title: '', body, sentiment: 'neutral' }] });
  const removePoint = (i: number) =>
    value && onChange({ ...value, highlights: value.highlights.filter((_, n) => n !== i) });

  const full = (value?.highlights.length ?? 0) >= MAX_HIGHLIGHTS;
  const note = preview?.note ?? null;
  const isDraft = !!value && !!preview && sameMacro({ ...value, format: 'bullets' }, { format: 'bullets', highlights: preview.draft });
  const origin = edited ? 'Edited' : note ? 'Saved note' : 'Auto-drafted';

  return (
    <div className="rounded-[10px] border border-border bg-surface-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 rounded-[10px] px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        <Globe2 className="h-3.5 w-3.5 shrink-0 text-ink-tertiary" />
        <span className="min-w-0 flex-1 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
          Market &amp; Macro Commentary (Editable)
        </span>
        {value && !loading && <Badge tone={edited ? 'warning' : 'neutral'}>{origin}</Badge>}
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-ink-tertiary transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div id={bodyId} className="space-y-3 border-t border-border p-4">
          {loading && <Skeleton className="h-32 w-full" />}

          {!loading && error && (
            <div role="alert" className="flex flex-wrap items-center gap-3">
              <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-ink-secondary">
                <span className="font-semibold text-ink">The market commentary could not be loaded.</span> {error}
              </p>
              <Button variant="outline" size="sm" onClick={onRetry}>
                Retry
              </Button>
            </div>
          )}

          {!loading && value && preview && (
            <>
              {note && !note.exact && !isDraft && (
                <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-warning/30 bg-warning-soft p-3">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
                  <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-ink-secondary">
                    <span className="font-semibold text-ink">Check these figures.</span> This text was saved for{' '}
                    {note.periodLabel} ({formatDate(note.from)} to {formatDate(note.to)}), which is not the period
                    you selected.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div role="group" aria-label="Format" className="inline-flex rounded-[8px] border border-border bg-white p-0.5">
                  {FORMATS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      aria-pressed={value.format === f.value}
                      disabled={disabled}
                      onClick={() => onChange({ ...value, format: f.value })}
                      className={cn(
                        'rounded-[6px] px-3 py-1 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                        value.format === f.value ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink',
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                {!isDraft && preview.draft.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    onClick={() => onChange({ ...value, highlights: preview.draft })}
                  >
                    Use this period&apos;s draft
                  </Button>
                )}
              </div>
              {value.format === 'paragraph' && (
                <p className="text-[12px] text-ink-tertiary">Printed as one paragraph, in this order, without the titles.</p>
              )}

              {value.highlights.length === 0 && (
                <p className="text-[12px] leading-relaxed text-ink-secondary">
                  With no points, the pack leaves this section out.
                </p>
              )}

              <ul className="space-y-3">
                {value.highlights.map((h, i) => (
                  <li key={i} className="space-y-2 rounded-[10px] border border-border bg-surface p-3">
                    <div className="flex items-center gap-2">
                      {value.format === 'bullets' && (
                        <Input
                          aria-label={`Point ${i + 1} title`}
                          placeholder="Title, e.g. Geopolitics & Global Flows"
                          maxLength={MAX_TITLE}
                          value={h.title}
                          disabled={disabled}
                          onChange={(e) => setPoint(i, { title: e.target.value })}
                          containerClassName="min-w-0 flex-1"
                          className="font-semibold"
                        />
                      )}
                      <Select
                        aria-label={`Point ${i + 1} sentiment`}
                        value={h.sentiment}
                        disabled={disabled}
                        onChange={(e) => setPoint(i, { sentiment: e.target.value as MacroSentiment })}
                        className="w-[120px]"
                      >
                        {SENTIMENTS.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </Select>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove point ${i + 1}`}
                        disabled={disabled}
                        onClick={() => removePoint(i)}
                        className="ml-auto shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <Textarea
                      aria-label={`Point ${i + 1} text`}
                      rows={2}
                      maxLength={MAX_BODY}
                      value={h.body}
                      disabled={disabled}
                      onChange={(e) => setPoint(i, { body: e.target.value })}
                      // Inline: the field's own min-height class would win over another class.
                      style={{ minHeight: 60 }}
                    />
                  </li>
                ))}
              </ul>

              <Button
                variant="outline"
                size="sm"
                disabled={disabled || full}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => addPoint()}
              >
                Add a point
              </Button>

              {preview.snapshot.missing.length > 0 && (
                <p className="text-[12px] leading-relaxed text-ink-tertiary">
                  Not measured for this period: {preview.snapshot.missing.join(', ')}. Add the figure yourself if it
                  matters to the client.
                </p>
              )}

              <div className="rounded-[10px] border border-border bg-surface p-3">
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-tertiary">
                  <Newspaper className="h-3.5 w-3.5" />
                  Headlines from this period
                </p>
                {preview.headlines.length === 0 ? (
                  <p className="text-[12px] leading-relaxed text-ink-secondary">
                    None about the economy were found in your news feed. Add what moved markets in your own words.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {preview.headlines.map((n) => (
                      <li key={`${n.publishedAt}${n.title}`} className="flex items-start gap-3 py-1.5">
                        <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-ink-secondary">
                          {n.title}
                          <span className="text-ink-tertiary">
                            {' '}
                            · {n.publisher}, {formatDate(n.publishedAt)}
                          </span>
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={disabled || full}
                          onClick={() => addPoint(n.title.slice(0, MAX_BODY))}
                          aria-label={`Add headline: ${n.title}`}
                        >
                          Add
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={saveForAll}
                  disabled={disabled}
                  onChange={(e) => onSaveForAll(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                />
                <span className="text-[13px] text-ink">
                  Save for all clients in this period
                  <span className="block text-[12px] text-ink-tertiary">
                    New packs for {preview.periodLabel} will open on this text. Packs already generated keep theirs.
                  </span>
                </span>
              </label>
            </>
          )}
        </div>
      )}
    </div>
  );
}
