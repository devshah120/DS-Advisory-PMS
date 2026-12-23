'use client';

import { useState } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';
import { Badge, Button, Drawer, EmptyState, Input, Select, useToast } from '@/components/ui';
import { importError, universalImportApi } from '@/lib/universal-import.api';
import { IMPORT_FIELDS } from '@/lib/import/headers';
import type { ImportPreset } from '@/lib/import/presets';
import { ACTION_LABEL, CANONICAL_ACTIONS, CURRENCIES, DATE_FORMATS, type CanonicalAction, type CurrencyCode, type DateFormat } from '@/lib/import/types';
import { InlineSelect } from './shared';

const MODE = { holdings: 'Holdings Snapshot', transactions: 'Transaction History' };
type Edit = Pick<ImportPreset, 'name' | 'dateFormat' | 'defaultCurrency' | 'actionMapJson' | 'currencyMapJson'>;

/** Rename, edit and delete saved mappings. Columns are re-mapped by uploading a file in that layout. */
export function PresetDrawer({
  isOpen,
  onClose,
  presets,
  onChange,
}: {
  isOpen: boolean;
  onClose: () => void;
  presets: ImportPreset[];
  onChange: (presets: ImportPreset[]) => void;
}) {
  const { toast } = useToast();
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Edit | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function act(what: string, work: () => Promise<void>) {
    setBusy(true);
    try {
      await work();
    } catch (err) {
      toast({ tone: 'error', title: `Could not ${what} the preset`, description: importError(err) });
    } finally {
      setBusy(false);
    }
  }
  const put = (p: ImportPreset) => onChange(presets.map((x) => (x.id === p.id ? p : x)).sort((a, b) => a.name.localeCompare(b.name)));

  const rename = () =>
    act('rename', async () => {
      if (!renaming?.name.trim()) return;
      put(await universalImportApi.renamePreset(renaming.id, renaming.name.trim()));
      setRenaming(null);
    });
  const save = (p: ImportPreset) =>
    act('save', async () => {
      if (!draft?.name.trim()) return;
      const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = p;
      const input = Object.fromEntries(Object.entries({ ...rest, ...draft }).filter(([k]) => k !== 'ownerId')) as typeof rest;
      put(await universalImportApi.savePreset(input));
      setEditing(null);
      toast({ tone: 'success', title: 'Preset saved' });
    });
  const remove = (id: string) =>
    act('delete', async () => {
      await universalImportApi.deletePreset(id);
      onChange(presets.filter((p) => p.id !== id));
      setDeleting(null);
    });

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="Manage Presets" description="Saved mappings, applied when a file has the same headers." width={520}>
      {presets.length === 0 ? (
        <EmptyState title="No presets yet" description='Tick "Save as Preset" when you map a file, and the next file in that layout maps itself.' />
      ) : (
        <ul className="space-y-3">
          {presets.map((p) => (
            <li key={p.id} className="rounded-[12px] border border-border p-3.5">
              {renaming?.id === p.id ? (
                <form
                  className="flex items-end gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    rename();
                  }}
                >
                  <Input label="Preset name" autoFocus maxLength={80} value={renaming.name} onChange={(e) => setRenaming({ id: p.id, name: e.target.value })} containerClassName="flex-1" />
                  <Button type="submit" loading={busy} disabled={!renaming.name.trim()}>Save</Button>
                  <Button type="button" variant="ghost" onClick={() => setRenaming(null)}>Cancel</Button>
                </form>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge tone="neutral">{MODE[p.uploadMode]}</Badge>
                      <Badge tone="neutral">{p.defaultCurrency}</Badge>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setRenaming({ id: p.id, name: p.name })}>Rename</Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setEditing(editing === p.id ? null : p.id);
                        setDraft({ name: p.name, dateFormat: p.dateFormat, defaultCurrency: p.defaultCurrency, actionMapJson: { ...p.actionMapJson }, currencyMapJson: { ...p.currencyMapJson } });
                      }}
                    >
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleting(p.id)}>Delete</Button>
                  </div>
                </div>
              )}

              {deleting === p.id && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-ink">
                  Delete this preset? Past imports are not affected.
                  <span className="flex gap-2">
                    <Button size="sm" variant="danger" loading={busy} onClick={() => remove(p.id)}>Delete</Button>
                    <Button size="sm" variant="outline" onClick={() => setDeleting(null)}>Keep</Button>
                  </span>
                </div>
              )}

              {editing === p.id && draft && (
                <div className="mt-4 space-y-4 border-t border-border pt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <Select label="Date Format" value={draft.dateFormat} onChange={(e) => setDraft({ ...draft, dateFormat: e.target.value as DateFormat })}>
                      {DATE_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </Select>
                    <Select label="Fallback Currency" value={draft.defaultCurrency} onChange={(e) => setDraft({ ...draft, defaultCurrency: e.target.value as CurrencyCode })}>
                      {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
                    </Select>
                  </div>
                  {Object.keys(draft.actionMapJson).length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[13px] font-medium text-ink">Action values</p>
                      <ul className="space-y-1.5">
                        {Object.entries(draft.actionMapJson).map(([raw, action]) => (
                          <li key={raw} className="flex items-center gap-2">
                            <span className="min-w-0 flex-1 truncate text-[13px] text-ink-secondary" title={raw}>{raw}</span>
                            <div className="w-52 shrink-0">
                              <InlineSelect
                              aria-label={`Meaning of ${raw}`}
                              value={action}
                              onChange={(e) => setDraft({ ...draft, actionMapJson: { ...draft.actionMapJson, [raw]: e.target.value as CanonicalAction } })}
                            >
                              {CANONICAL_ACTIONS.map((a) => <option key={a} value={a}>{ACTION_LABEL[a]}</option>)}
                            </InlineSelect>
                            </div>
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label={`Forget ${raw}`}
                              onClick={() => setDraft({ ...draft, actionMapJson: Object.fromEntries(Object.entries(draft.actionMapJson).filter(([k]) => k !== raw)) })}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div>
                    <p className="mb-1.5 text-[13px] font-medium text-ink">Columns</p>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
                      {IMPORT_FIELDS.filter((f) => p.columnMapJson[f.field]).map((f) => (
                        <div key={f.field} className="contents">
                          <dt className="text-ink-secondary">{f.label}</dt>
                          <dd className="truncate text-ink">{p.columnMapJson[f.field]!.header}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-2 text-xs text-ink-secondary">To change columns, upload a file in this layout, choose Edit Mapping and save the preset again.</p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                    <Button loading={busy} onClick={() => save(p)}>Save Changes</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
