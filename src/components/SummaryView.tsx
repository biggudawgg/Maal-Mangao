import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowDown,
  Check,
  Copy,
  MessageCircle,
  Mic,
  Settings,
  Square,
  Trash2,
} from 'lucide-react';
import { Completion, Sheet, tote } from './ShopUI.tsx';
import { OrderLines } from './OrderLines.tsx';
import type { ShopSettings, StockItem } from '../shared/types.ts';
import { MicrophoneRecorder, isAudioRecordingSupported } from '../voice/audioRecorder.ts';
import { playFeedbackBeep } from '../voice/tts.ts';

interface SummaryViewProps {
  items: StockItem[];
  onEditLine: (id: string, quantity: number, unit: string) => void;
  listName?: string;
  settings: ShopSettings;
  authToken?: string;
  whatsappUrlOverride?: string | null;
  whatsappMessageOverride?: string | null;
  onUpdateSettings?: (next: ShopSettings) => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onClearList: () => void;
  onMarkSent: () => void;
}

function sortByDemand(items: StockItem[]): StockItem[] {
  return [...items].sort((a, b) => {
    if (b.asked_count !== a.asked_count) return b.asked_count - a.asked_count;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

function buildOrderMessage(items: StockItem[], settings: ShopSettings): string {
  const sorted = sortByDemand(items);
  const greeting = settings.supplierName?.trim() ? `Namaste ${settings.supplierName.trim()},` : 'Namaste,';
  const dateLabel = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
  const lines = sorted.map((item, idx) => {
    const qty =
      item.quantity && item.quantity > 0
        ? ` - ${item.quantity}${item.unit ? ' ' + item.unit : ''}`
        : ' - quantity to confirm';
    return `${idx + 1}. ${item.name}${qty}`;
  });
  return [
    greeting,
    `Maal Mangao order (${dateLabel}):`,
    ...lines,
    '',
    'Please confirm delivery. Thank you.',
  ].join('\n');
}

function buildWaLink(phone: string, message: string): string {
  const digits = (phone || '').replace(/[^\d]/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const encoded = encodeURIComponent(message);
  return normalized ? `https://wa.me/${normalized}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export const SummaryView: React.FC<SummaryViewProps> = ({
  items,
  onEditLine,
  listName,
  settings,
  authToken,
  whatsappUrlOverride,
  whatsappMessageOverride,
  onUpdateSettings,
  onBack,
  onOpenSettings,
  onClearList,
  onMarkSent,
}) => {
  const recorderRef = useRef<MicrophoneRecorder | null>(null);
  if (!recorderRef.current) {
    recorderRef.current = new MicrophoneRecorder();
  }
  const micSupported = isAudioRecordingSupported();

  const preview = useRef<HTMLDivElement>(null);
  const [copyError, setCopyError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const [supplierNameDraft, setSupplierNameDraft] = useState(settings.supplierName || '');
  const [supplierPhoneDraft, setSupplierPhoneDraft] = useState(settings.supplierPhone || '');
  const [hasEditedSupplier, setHasEditedSupplier] = useState(false);
  const [openingMic, setOpeningMic] = useState(false);
  const [isRecordingSupplier, setIsRecordingSupplier] = useState(false);
  const [isProcessingSupplier, setIsProcessingSupplier] = useState(false);
  const [supplierVoiceError, setSupplierVoiceError] = useState<string | null>(null);

  useEffect(() => {
    setSupplierNameDraft((previous) =>
      previous.trim() === settings.supplierName ? previous : settings.supplierName || '',
    );
    setSupplierPhoneDraft((previous) =>
      previous.trim() === settings.supplierPhone ? previous : settings.supplierPhone || '',
    );
  }, [settings.supplierName, settings.supplierPhone]);

  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recorderRef.current?.abort();
    };
  }, []);

  const liveSettings: ShopSettings = {
    ...settings,
    supplierName: supplierNameDraft,
    supplierPhone: supplierPhoneDraft,
  };

  const sortedItems = sortByDemand(items);
  const [missingOnly, setMissingOnly] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const missing = sortedItems.filter((item) => !item.quantity || item.quantity <= 0);
  const visible = missingOnly ? missing : sortedItems;
  const useOverride =
    !hasEditedSupplier && missing.length === 0 && whatsappMessageOverride && whatsappUrlOverride;
  const message =
    useOverride && whatsappMessageOverride
      ? whatsappMessageOverride
      : buildOrderMessage(sortedItems, liveSettings);
  const waUrl =
    useOverride && whatsappUrlOverride ? whatsappUrlOverride : buildWaLink(supplierPhoneDraft, message);

  const applySupplierUpdate = (nextName: string, nextPhone: string) => {
    setHasEditedSupplier(true);
    setCopied(false);
    setCopyError(false);
    setSupplierNameDraft(nextName);
    setSupplierPhoneDraft(nextPhone);
    onUpdateSettings?.({
      ...settings,
      supplierName: nextName.trim(),
      supplierPhone: nextPhone.trim(),
    });
  };

  const handleToggleSupplierMic = async () => {
    if (!micSupported || openingMic || isProcessingSupplier) return;

    if (isRecordingSupplier) {
      setIsRecordingSupplier(false);
      playFeedbackBeep('stop');
      setIsProcessingSupplier(true);
      setSupplierVoiceError(null);
      try {
        const recorded = await recorderRef.current!.stop();
        const res = await fetch('/api/transcribe-supplier', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify({
            audioBase64: recorded.audioBase64,
            audioMimeType: recorded.audioMimeType,
            language: settings.defaultLanguage || 'auto',
          }),
        });
        const data = (await res.json()) as {
          supplierName?: string;
          supplierPhone?: string;
          transcript?: string;
          error?: string;
        };
        if (!res.ok || data.error) {
          setSupplierVoiceError(data.error || 'Could not catch supplier details. Please type below.');
          return;
        }
        const nextName = data.supplierName?.trim() || supplierNameDraft;
        const nextPhone = data.supplierPhone?.trim() || supplierPhoneDraft;
        if (!nextName && !nextPhone) {
          setSupplierVoiceError('Could not hear a supplier name or number. Please try again or type.');
          return;
        }
        if (alive.current) applySupplierUpdate(nextName, nextPhone);
      } catch (err) {
        setSupplierVoiceError(
          err instanceof Error ? err.message : 'Microphone error. Please type supplier name below.',
        );
      } finally {
        setIsProcessingSupplier(false);
      }
      return;
    }

    setSupplierVoiceError(null);
    try {
      setOpeningMic(true);
      await recorderRef.current!.start();
      if (!alive.current) {
        recorderRef.current?.abort();
        return;
      }
      setIsRecordingSupplier(true);
      playFeedbackBeep('start');
    } catch {
      setIsRecordingSupplier(false);
      setSupplierVoiceError('Microphone permission denied. Please type supplier name below.');
    } finally {
      setOpeningMic(false);
    }
  };
  const locked = !!editing || isRecordingSupplier || isProcessingSupplier || openingMic;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setCopyError(false);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
    }
  };
  if (!items.length)
    return (
      <section className="mm-no-order">
        <img src={tote} alt="" />
        <h1>No items to order yet</h1>
        <p>Use the counter to add a few products to {listName}.</p>
        <button className="mm-solid" onClick={onBack}>
          <ArrowLeft />
          Back to counter
        </button>
      </section>
    );
  return (
    <>
      <div className="mm-page-head">
        <h1>Order summary</h1>
        <button className="mm-link mm-danger" disabled={locked} onClick={() => setConfirmClear(true)}>
          <Trash2 />
          Clear list
        </button>
      </div>
      <section className="mm-summary">
        <div className="mm-review">
          <div className="mm-ready">
            <div>
              <div className="mm-review-title">
                <h2>{listName || 'Stock list'}</h2>
                <Completion count={items.length - missing.length} total={items.length} />
              </div>
              {missing.length ? (
                <p>
                  {missing.length} {missing.length === 1 ? 'quantity needs' : 'quantities need'}{' '}
                  confirmation
                </p>
              ) : (
                <span className="mm-checked">
                  <Check />
                  All quantities set
                </span>
              )}
            </div>
            <img src={tote} alt="" />
          </div>
          <button
            className="mm-jump mm-link"
            disabled={locked}
            onClick={() => {
              preview.current?.focus({ preventScroll: true });
              preview.current?.scrollIntoView({ block: 'start' });
            }}
          >
            Preview message <ArrowDown />
          </button>
          <div className="mm-segments">
            <button disabled={!!editing} onClick={() => setMissingOnly(false)} aria-pressed={!missingOnly}>
              All items · {items.length}
            </button>
            <button disabled={!!editing} onClick={() => setMissingOnly(true)} aria-pressed={missingOnly}>
              Missing quantity · {missing.length}
            </button>
          </div>
          {!visible.length ? (
            <p className="mm-muted" role="status">
              All quantities set. Choose All items to review your order.
            </p>
          ) : (
            <OrderLines
              items={visible}
              editing={editing}
              onEditingChange={setEditing}
              onSave={(id, quantity, unit) => {
                onEditLine(id, quantity, unit);
                setCopied(false);
                setCopyError(false);
              }}
            />
          )}
        </div>
        <div className="mm-share" ref={preview} tabIndex={-1}>
          <div className="mm-heading">
            <h2>Supplier</h2>
            <button className="mm-icon" onClick={onOpenSettings} aria-label="Open supplier settings">
              <Settings />
            </button>
          </div>
          <div className="mm-fields">
            <label>
              Supplier name
              <input
                type="text"
                value={supplierNameDraft}
                placeholder="Optional"
                onChange={(e) => applySupplierUpdate(e.target.value, supplierPhoneDraft)}
              />
            </label>
            <label>
              Supplier WhatsApp number
              <input
                type="tel"
                value={supplierPhoneDraft}
                placeholder="Choose a contact in WhatsApp"
                onChange={(e) => applySupplierUpdate(supplierNameDraft, e.target.value)}
              />
            </label>
            {micSupported && (
              <button
                className="mm-soft"
                onClick={handleToggleSupplierMic}
                disabled={isProcessingSupplier || openingMic}
              >
                {isRecordingSupplier ? (
                  <>
                    <Square />
                    Stop recording
                  </>
                ) : (
                  <>
                    <Mic />
                    {openingMic
                      ? 'Allow microphone access'
                      : isProcessingSupplier
                        ? 'Listening…'
                        : 'Speak supplier details'}
                  </>
                )}
              </button>
            )}
            {supplierVoiceError && (
              <p role="alert" className="mm-error">
                {supplierVoiceError}
              </p>
            )}
          </div>
          <div className="mm-heading">
            <h2>Message preview</h2>
            <button
              className="mm-link"
              aria-label={copied ? 'Copied' : 'Copy message'}
              aria-live="polite"
              disabled={locked}
              onClick={copy}
            >
              {copied ? (
                <>
                  <Check />
                  Copied
                </>
              ) : (
                <>
                  <Copy />
                  Copy
                </>
              )}
            </button>
          </div>
          <pre>{message}</pre>
          {editing && (
            <p role="status" className="mm-muted">
              Save or cancel your edit before sharing.
            </p>
          )}
          {copyError && (
            <p className="mm-error" role="alert">
              Copy blocked. Select the preview text and copy it manually.
            </p>
          )}
          <a
            className="mm-solid mm-wide"
            href={locked ? undefined : waUrl}
            aria-disabled={locked}
            onClick={locked ? undefined : onMarkSent}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle />
            Send on WhatsApp
          </a>
          <button className="mm-link mm-wide mm-back" onClick={onBack}>
            <ArrowLeft />
            Back to counter
          </button>
        </div>
      </section>
      {confirmClear && (
        <Sheet title="Clear stock list?" close={() => setConfirmClear(false)}>
          <p>
            Save a snapshot and remove all {items.length} items from “{listName}”?
          </p>
          <div className="mm-pair">
            <button className="mm-soft" onClick={() => setConfirmClear(false)}>
              Keep list
            </button>
            <button className="mm-solid mm-delete" onClick={onClearList}>
              Clear list
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
};
