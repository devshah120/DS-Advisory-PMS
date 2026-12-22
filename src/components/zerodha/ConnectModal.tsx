'use client';

import { useEffect, useState } from 'react';
import { Copy } from 'lucide-react';
import { Button, Input, Modal, useToast } from '@/components/ui';
import { zerodhaApi, zerodhaError, zerodhaRedirectUrl, type ZerodhaDetail } from '@/lib/zerodha.api';

/** The one-time setup of a client's Kite app. */
export function ConnectModal({
  detail,
  isOpen,
  onClose,
  onSaved,
}: {
  detail: ZerodhaDetail;
  isOpen: boolean;
  onClose: () => void;
  onSaved: (d: ZerodhaDetail) => void;
}) {
  const { toast } = useToast();
  const { connection } = detail;
  const [userId, setUserId] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState<'save' | 'disconnect' | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setUserId(connection.zerodhaUserId ?? '');
    setApiKey(connection.apiKey ?? '');
    setSecret('');
    setConfirming(false);
  }, [isOpen, connection.zerodhaUserId, connection.apiKey]);

  async function run(kind: 'save' | 'disconnect') {
    setBusy(kind);
    try {
      const next =
        kind === 'save'
          ? await zerodhaApi.save(detail.clientId, {
              zerodhaUserId: userId.trim(),
              apiKey: apiKey.trim(),
              ...(secret.trim() ? { apiSecret: secret.trim() } : {}),
            })
          : await zerodhaApi.disconnect(detail.clientId);
      onSaved(next);
      onClose();
      toast({ tone: 'success', title: kind === 'save' ? 'Zerodha account saved' : 'Zerodha account disconnected' });
    } catch (err) {
      toast({ tone: 'error', title: kind === 'save' ? 'Could not save' : 'Could not disconnect', description: zerodhaError(err) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Connect ${detail.clientName}`}
      size="lg"
      footer={
        <>
          {connection.configured && (
            <Button
              variant={confirming ? 'danger' : 'ghost'}
              className="mr-auto"
              loading={busy === 'disconnect'}
              disabled={busy !== null}
              onClick={() => (confirming ? run('disconnect') : setConfirming(true))}
            >
              {confirming ? 'Delete the key and disconnect' : 'Disconnect'}
            </Button>
          )}
          <Button variant="outline" onClick={onClose} disabled={busy !== null}>
            Cancel
          </Button>
          <Button
            onClick={() => run('save')}
            loading={busy === 'save'}
            disabled={busy !== null || !userId.trim() || !apiKey.trim() || (!connection.configured && !secret.trim())}
          >
            Save
          </Button>
        </>
      }
    >
      <ol className="list-decimal space-y-1.5 pl-5 text-[13px] text-ink-secondary">
        <li>
          Sign in at{' '}
          <a className="text-brand underline" href="https://developers.kite.trade" target="_blank" rel="noreferrer">
            developers.kite.trade
          </a>{' '}
          and create an app of type Personal, which is free.
        </li>
        <li>Enter this client&apos;s Zerodha client ID in the app. Each client needs their own app.</li>
        <li>Set the Redirect URL to the address below.</li>
        <li>Copy the API key and API secret here.</li>
      </ol>
      <div className="mt-4 flex items-center gap-2 rounded-[10px] border border-border bg-surface-2 px-3 py-2">
        <code className="min-w-0 flex-1 break-all text-xs text-ink">{isOpen ? zerodhaRedirectUrl() : ''}</code>
        <Button
          size="sm"
          variant="outline"
          leftIcon={<Copy className="h-3.5 w-3.5" />}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(zerodhaRedirectUrl());
              toast({ tone: 'success', title: 'Redirect URL copied' });
            } catch {
              toast({ tone: 'error', title: 'Could not copy. Select the address and copy it.' });
            }
          }}
        >
          Copy
        </Button>
      </div>
      <div className="mt-4 space-y-3">
        <Input
          label="Zerodha Client ID"
          placeholder="AB1234"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          autoComplete="off"
          required
        />
        <Input label="API Key" value={apiKey} onChange={(e) => setApiKey(e.target.value)} autoComplete="off" required />
        <Input
          label="API Secret"
          type="password"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          autoComplete="new-password"
          placeholder={connection.configured ? 'Saved. Leave empty to keep it.' : ''}
          required={!connection.configured}
        />
      </div>
      <p className="mt-3 text-xs text-ink-tertiary">
        The secret is stored encrypted and is never shown again. Orbit360 only reads the account. It has no code to place an
        order.
      </p>
    </Modal>
  );
}
