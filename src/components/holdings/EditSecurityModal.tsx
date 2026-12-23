'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Lock, RefreshCw } from 'lucide-react';
import { Modal, Button, Input, Select, useToast } from '@/components/ui';
import { securityMasterApi, type SecurityMaster, type SecurityOptions } from '@/lib/securityMaster.api';
import { syncToast } from '@/components/corporate-actions/shared';
import { holdingCode, isMutualFundSymbol } from '@/lib/asset-class';
import { caHubApi } from '@/lib/ca-hub.api';
import { isMissingSecurityName, type ExportIssue } from '@/lib/holdingsExport';
import { formatCurrency, cn } from '@/lib/utils';
import type { PricingMode } from '@/types';

/**
 * The security this dialog edits: the symbol, plus what the row on screen
 * already knows so the form can paint before the master record loads.
 */
export interface EditableSecurity {
  symbol: string;
  name: string;
  /** The price the row is showing, for the "currently" hint beside the modes. */
  lastPrice?: number;
  priceFetchFailed?: boolean;
  /** What the pre-export check flagged, when opened from it: those fields must be answered. */
  issues?: ExportIssue[];
}

const CUSTOM = '__custom__';
/** The Cap/Type a par-priced line almost always is; offered when Par is chosen. */
const CASH_TYPE = 'Cash / Money Market';
/** An EDGAR name last filed more than this many years ago is offered, not filled in. */
const STALE_YEARS = 3;

const PRICING_COPY: Record<PricingMode, { label: string; hint: string }> = {
  LIVE_MARKET: { label: 'Live market', hint: 'Quoted from the market on every read.' },
  MANUAL_PRICE: { label: 'Manual price', hint: 'A fixed price you enter. 0 values a delisted or worthless line at nil.' },
  PAR_FIXED: { label: 'Par (1.00)', hint: 'Locked at 1.00, for cash, deposits and money-market lines.' },
};

/**
 * Edit one security's master record: name, asset class, sector, Cap/Type and
 * how it is priced.
 *
 * The edit is to the SYMBOL, not to this one row: every account holding it is
 * corrected at once, and the save is marked as a person's decision so the
 * sector classifier, OpenFIGI and the provider refresh never overwrite it.
 * Quantity and cost are not here — those are the ledger's (Edit Position).
 */
export function EditSecurityModal({
  security,
  currency,
  onClose,
  onSaved,
}: {
  /** Null closes the dialog. */
  security: EditableSecurity | null;
  currency: string;
  onClose: () => void;
  onSaved?: (saved: SecurityMaster) => void;
}) {
  const { toast } = useToast();
  const [options, setOptions] = useState<SecurityOptions | null>(null);
  const [master, setMaster] = useState<SecurityMaster | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // The form.
  const [company, setCompany] = useState('');
  const [assetCategory, setAssetCategory] = useState('EQUITY');
  const [sectorChoice, setSectorChoice] = useState('');
  const [customSector, setCustomSector] = useState('');
  const [instrumentType, setInstrumentType] = useState('');
  const [pricingMode, setPricingMode] = useState<PricingMode>('LIVE_MARKET');
  const [manualPrice, setManualPrice] = useState('');
  /** The automatic name lookup for a security saved under its bare code. */
  const [nameLookup, setNameLookup] = useState<'idle' | 'looking' | 'none' | 'OPENFIGI' | 'EDGAR'>('idle');
  /** An EDGAR name too old to fill in on its own: shown with its year, taken only by a click. */
  const [staleName, setStaleName] = useState<{ name: string; year: string } | null>(null);

  const open = security !== null;

  useEffect(() => {
    if (!security) return;
    let live = true;
    setMaster(null);
    setLoadError(null);
    setNameLookup('idle');
    setStaleName(null);
    setCompany(security.name);
    Promise.all([options ?? securityMasterApi.options(), securityMasterApi.get(security.symbol)])
      .then(([opts, m]) => {
        if (!live) return;
        setOptions(opts);
        setMaster(m);
        setCompany(m.company);
        if (isMissingSecurityName(m.company, security.symbol, holdingCode(security.symbol))) {
          // Ask OpenFIGI / SEC EDGAR; the answer fills the field only if it is
          // still untouched, and nothing is saved until the person presses Save.
          setNameLookup('looking');
          securityMasterApi
            .suggestName(security.symbol)
            .then((s) => {
              if (!live) return;
              if (!s.name || !s.source) return setNameLookup('none');
              // A CUSIP whose last 13F is years old may since have been
              // reissued (a dead stock's number on a 401(k) trust): offer it
              // with its date rather than filling it in.
              const year = s.lastFiled?.slice(0, 4);
              if (s.source === 'EDGAR' && year && Number(year) < new Date().getFullYear() - STALE_YEARS) {
                setStaleName({ name: s.name, year });
                return setNameLookup('none');
              }
              setCompany((cur) => (cur.trim() === m.company.trim() ? s.name! : cur));
              setNameLookup(s.source);
            })
            .catch(() => live && setNameLookup('none'));
        }
        setAssetCategory(m.assetCategory ?? 'EQUITY');
        const known = opts.sectors.some((s) => s === m.sector);
        const unset = /^(unclassified|uncategorized|unknown|)$/i.test(m.sector.trim());
        setSectorChoice(unset ? '' : known ? m.sector : CUSTOM);
        setCustomSector(!unset && !known ? m.sector : '');
        setInstrumentType(m.instrumentType ?? '');
        setPricingMode(m.pricingMode);
        setManualPrice(m.manualPrice != null ? String(m.manualPrice) : '');
      })
      .catch((e: any) => {
        if (!live) return;
        setLoadError(e?.response?.data?.message || 'Could not load this security.');
      });
    return () => {
      live = false;
    };
    // `options` is loaded once and reused; re-running on it would refetch the master.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [security]);

  const sector = sectorChoice === CUSTOM ? customSector.trim() : sectorChoice;
  const priceNumber = manualPrice.trim() === '' ? NaN : Number(manualPrice);

  // "Automatic" bands from the live market cap. A par line has none, and the
  // export check has already found none for a flagged one, so leaving it on
  // Automatic would save a record that prints Unclassified again.
  const capRequired = pricingMode === 'PAR_FIXED' || !!security?.issues?.includes('CAP_TYPE');

  function choosePricing(mode: PricingMode) {
    setPricingMode(mode);
    if (mode === 'PAR_FIXED' && !instrumentType && options?.instrumentTypes.includes(CASH_TYPE)) {
      setInstrumentType(CASH_TYPE);
    }
  }

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!company.trim()) e.company = 'A name is required';
    else if (security && isMissingSecurityName(company, security.symbol, holdingCode(security.symbol))) {
      e.company = 'Type the security’s name — the code alone prints as a gap';
    }
    if (capRequired && !instrumentType) {
      e.instrumentType = 'No market cap to band from — choose a Cap/Type';
    }
    if (!sector) e.sector = sectorChoice === CUSTOM ? 'Type the custom sector' : 'Choose a sector';
    else if (sector.length > 40) e.sector = '40 characters at most';
    if (pricingMode === 'MANUAL_PRICE' && (!Number.isFinite(priceNumber) || priceNumber < 0)) {
      e.manualPrice = 'Enter a price of 0 or more';
    }
    return e;
  }, [company, security, capRequired, instrumentType, sector, sectorChoice, pricingMode, priceNumber]);

  const valid = Object.keys(errors).length === 0;

  async function save() {
    if (!security || !valid) return;
    setSaving(true);
    try {
      const saved = await securityMasterApi.update(security.symbol, {
        company: company.trim(),
        assetCategory,
        sector,
        instrumentType: instrumentType || null,
        pricingMode,
        manualPrice: pricingMode === 'MANUAL_PRICE' ? priceNumber : null,
      });
      toast({
        tone: 'success',
        title: `${saved.company} updated`,
        description:
          saved.holdingsUpdated > 1
            ? `Applied to ${saved.holdingsUpdated} accounts holding this security.`
            : 'Applied. Automated syncs will not overwrite it.',
      });
      onSaved?.(saved);
      onClose();
    } catch (e: any) {
      const msg = e?.response?.data?.message;
      toast({ tone: 'error', title: 'Could not save the security', description: Array.isArray(msg) ? msg.join('; ') : msg || 'Please try again.' });
    } finally {
      setSaving(false);
    }
  }

  /** Looks for splits, dividends and filings on this one security. */
  async function syncTicker() {
    setSyncing(true);
    try {
      const r = await caHubApi.syncTicker(security!.symbol);
      toast(syncToast(r.outcomes));
    } catch (e: any) {
      toast({ tone: 'error', title: 'Could not check this ticker', description: e?.response?.data?.message || 'Please try again.' });
    } finally {
      setSyncing(false);
    }
  }

  const loading = open && !master && !loadError;

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      size="lg"
      title="Edit security"
      description={security ? `${holdingCode(security.symbol)} · applies to every account holding it` : undefined}
      footer={
        <div className="flex w-full items-center justify-end gap-2">
          {security && !isMutualFundSymbol(security.symbol) && !master?.parOnly && (
            <Button variant="ghost" className="mr-auto" title="Check this security for splits, dividends and filings" leftIcon={<RefreshCw className="h-4 w-4" />} loading={syncing} disabled={saving} onClick={() => void syncTicker()}>
              Sync This Ticker
            </Button>
          )}
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => void save()} loading={saving} disabled={!valid || saving || !master}>
            Save
          </Button>
        </div>
      }
    >
      {loadError ? (
        <div className="flex items-start gap-2 rounded-[10px] border border-red-200 bg-danger-soft p-3 text-[13px] text-danger">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {loadError}
        </div>
      ) : (
        <div className={cn('space-y-4', loading && 'pointer-events-none opacity-60')}>
          {master?.isManualOverride && (
            <p className="flex items-center gap-1.5 text-xs text-ink-secondary">
              <Lock className="h-3.5 w-3.5" />
              Set by hand — automated sector and price syncs leave this security alone.
            </p>
          )}

          <Input
            label="Company / security name"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            error={nameLookup === 'looking' ? undefined : errors.company}
            helper={nameLookup === 'looking' ? 'Looking the code up on OpenFIGI and SEC EDGAR…' : undefined}
            success={
              nameLookup === 'EDGAR'
                ? 'Found in SEC EDGAR 13F filings. Check it against the statement, then Save.'
                : nameLookup === 'OPENFIGI'
                  ? 'Found on OpenFIGI. Check it against the statement, then Save.'
                  : undefined
            }
            maxLength={120}
            required
          />
          {staleName && errors.company && (
            <p className="-mt-3 text-xs text-ink-secondary">
              SEC EDGAR last listed this CUSIP as <span className="font-medium text-ink">{staleName.name}</span> in a{' '}
              {staleName.year} filing. The number may have been reissued since, so use the name on the statement.{' '}
              <button type="button" className="font-medium text-brand hover:underline" onClick={() => setCompany(staleName.name)}>
                Use it anyway
              </button>
            </p>
          )}
          {nameLookup === 'none' && !staleName && errors.company && (
            <p className="-mt-3 text-xs text-ink-secondary">
              No public source (OpenFIGI, SEC EDGAR) knows this code; take the name from the custodian statement.
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select label="Asset class" value={assetCategory} onChange={(e) => setAssetCategory(e.target.value)}>
              {(options?.assetCategories ?? [{ value: 'EQUITY', label: 'Equity' }]).map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </Select>

            <Select
              label="Market cap / instrument type"
              value={instrumentType}
              onChange={(e) => setInstrumentType(e.target.value)}
              helper={instrumentType || capRequired ? undefined : 'Banded from the live market cap.'}
              error={errors.instrumentType}
              required={capRequired}
            >
              <option value="">Automatic</option>
              {(options?.instrumentTypes ?? []).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Sector / category"
              value={sectorChoice}
              onChange={(e) => setSectorChoice(e.target.value)}
              error={sectorChoice === CUSTOM ? undefined : errors.sector}
              required
            >
              <option value="">Choose…</option>
              {(options?.sectors ?? []).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
              <option value={CUSTOM}>Custom…</option>
            </Select>
            {sectorChoice === CUSTOM && (
              <Input
                label="Custom sector"
                value={customSector}
                onChange={(e) => setCustomSector(e.target.value)}
                placeholder="e.g. Stable Value Fund"
                error={errors.sector}
                maxLength={40}
              />
            )}
          </div>

          <fieldset>
            <legend className="mb-1.5 block text-[13px] font-medium text-ink">Pricing</legend>
            <div className="space-y-2">
              {(master?.parOnly ? (['PAR_FIXED'] as PricingMode[]) : (Object.keys(PRICING_COPY) as PricingMode[])).map((mode) => (
                <label
                  key={mode}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-[10px] border px-3 py-2.5 transition-colors',
                    pricingMode === mode ? 'border-brand bg-brand-soft' : 'border-border hover:bg-surface-2',
                  )}
                >
                  <input
                    type="radio"
                    name="pricingMode"
                    className="mt-1 accent-brand"
                    checked={pricingMode === mode}
                    onChange={() => choosePricing(mode)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-ink">{PRICING_COPY[mode].label}</span>
                    <span className="block text-xs text-ink-secondary">{PRICING_COPY[mode].hint}</span>
                    {mode === 'LIVE_MARKET' && security?.priceFetchFailed && (
                      <span className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        No live quote right now
                        {security.lastPrice != null ? ` — showing the last stored ${formatCurrency(security.lastPrice, currency)}` : ''}.
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </div>
            {master?.parOnly && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-secondary">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                Held under its CUSIP, so it is always valued at par. No market or manual price applies.
              </p>
            )}
            {pricingMode === 'MANUAL_PRICE' && (
              <div className="mt-3 max-w-[220px]">
                <Input
                  label="Price per unit"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={manualPrice}
                  onChange={(e) => setManualPrice(e.target.value)}
                  error={errors.manualPrice}
                  placeholder="0.00"
                />
              </div>
            )}
          </fieldset>

          {master?.figi && (
            <p className="text-2xs text-ink-tertiary">
              OpenFIGI {master.figi}
              {master.figiMarketSector ? ` · ${master.figiMarketSector}` : ''}
              {master.figiSecurityType ? ` · ${master.figiSecurityType}` : ''}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
