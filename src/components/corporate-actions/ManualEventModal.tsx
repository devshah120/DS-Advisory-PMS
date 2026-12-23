'use client';

import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Notice } from '@/components/imports/shared';
import { Button, Input, Modal, Select, useToast } from '@/components/ui';
import { caHubApi, type ActionType, type FilingAlert, type Tier } from '@/lib/ca-hub.api';
import { EMPTY_TERMS, MANUAL_TYPES, editsFrom, fieldsFor, termErrors, typeLabel, type TermsForm } from '@/lib/ca-terms';
import type { Market } from '@/lib/market-scope';
import { importError } from '@/lib/universal-import.api';
import { formatDate } from '@/lib/utils';
import { TermsFields } from './shared';

const TIERS: Array<{ value: Tier; label: string }> = [
  { value: 'EXCHANGE', label: 'Exchange notice (NSE, BSE, NYSE…)' },
  { value: 'COMPANY_IR', label: 'Company announcement' },
  { value: 'REGULATORY_FILING', label: 'Regulatory filing (Form 8937, 8-K)' },
  { value: 'UNVERIFIED', label: 'Somewhere else' },
];

/** Adds an event no feed carries, usually a demerger's cost split. A filing alert opens it part filled in. */
export function ManualEventModal({ filing, onClose, onAdded }: { filing?: FilingAlert; onClose: () => void; onAdded: () => void }) {
  const { toast } = useToast();
  const [type, setType] = useState<ActionType>('DEMERGER');
  const [market, setMarket] = useState<Market>(filing ? 'US' : 'INDIA');
  const [symbol, setSymbol] = useState(filing?.symbol ?? '');
  const [company, setCompany] = useState(filing?.company ?? '');
  const [tier, setTier] = useState<Tier>(filing ? 'REGULATORY_FILING' : 'EXCHANGE');
  const [sourceUrl, setSourceUrl] = useState(filing?.url ?? '');
  const [terms, setTerms] = useState<TermsForm>(EMPTY_TERMS);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errors = termErrors(type, terms);
  const badUrl = sourceUrl.trim() !== '' && !/^https?:\/\/\S+\.\S+/.test(sourceUrl.trim());

  async function save() {
    setTried(true);
    if (Object.keys(errors).length > 0 || !symbol.trim() || badUrl) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await caHubApi.addEvent({
        ...editsFrom(type, terms),
        actionType: type,
        market,
        symbol: symbol.trim().toUpperCase(),
        company: company.trim() || undefined,
        tier,
        sourceUrl: sourceUrl.trim() || undefined,
        filingId: filing?.id,
      });
      toast({
        tone: 'success',
        title: saved.alreadyKnown ? `${saved.label} updated` : `${saved.label} added`,
        description: saved.alreadyKnown ? 'It was already in the queue. Your figures replace the ones it had.' : 'It is in the review queue, ready to approve and apply.',
      });
      onAdded();
    } catch (err) {
      setError(importError(err));
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen
      size="2xl"
      onClose={() => !saving && onClose()}
      title={filing ? 'Convert Filing to Corporate Action' : 'Add Manual Event'}
      description="It waits in the review queue. No portfolio changes until it is applied."
      footer={
        <>
          <Button variant="outline" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={save}>Add to Queue</Button>
        </>
      }
    >
      <div className="space-y-4">
        {filing && (
          <Notice action={<a href={filing.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:underline">Open Filing <ExternalLink className="h-3.5 w-3.5" /></a>}>
            {filing.form}, filed {formatDate(filing.filingDate)}. {filing.note} Read the ex-date and the figures from the filing.
          </Notice>
        )}
        {error && <Notice tone="warning">{error}</Notice>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select label="Type" value={type} disabled={saving} onChange={(e) => setType(e.target.value as ActionType)}>
            {MANUAL_TYPES.map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}
          </Select>
          <Select label="Market" value={market} disabled={saving || !!filing} onChange={(e) => setMarket(e.target.value as Market)}>
            <option value="INDIA">India</option>
            <option value="US">US and Global</option>
          </Select>
          <Input label="Symbol" required maxLength={20} placeholder={market === 'INDIA' ? 'RELIANCE' : 'AAPL'} helper={market === 'INDIA' ? 'NSE symbol. End with .BO for BSE.' : undefined} disabled={saving} error={tried && !symbol.trim() ? 'Required' : undefined} value={symbol} onChange={(e) => setSymbol(e.target.value)} />
          <Input label="Company" maxLength={200} disabled={saving} value={company} onChange={(e) => setCompany(e.target.value)} />
        </div>
        <TermsFields type={type} form={terms} errors={tried ? errors : {}} disabled={saving} onChange={setTerms} className="border-t border-border pt-4" />
        {fieldsFor(type).includes('resultingCostPct') && terms.resultingCostPct && Number(terms.resultingCostPct) <= 100 && (
          <p className="text-[13px] text-ink-secondary">The original company keeps {Number((100 - Number(terms.resultingCostPct)).toFixed(6))}% of the cost.</p>
        )}
        <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2">
          <Select label="Figures Read From" value={tier} disabled={saving} onChange={(e) => setTier(e.target.value as Tier)}>
            {TIERS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
          <Input label="Link to the Notice" type="url" placeholder="https://" maxLength={500} disabled={saving} error={tried && badUrl ? 'Enter a full web address' : undefined} value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} />
        </div>
      </div>
    </Modal>
  );
}
