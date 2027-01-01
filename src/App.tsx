import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  ArrowUp,
  BookOpen,
  Check,
  ClipboardList,
  Edit3,
  Languages,
  LoaderCircle,
  LogOut,
  Mic,
  RotateCcw,
  Settings,
  Square,
  Store,
  WifiOff,
  X,
} from 'lucide-react';
import { StockDesk } from './components/StockDesk.tsx';
import { Wordmark, Sheet } from './components/ShopUI.tsx';
import './shop.css';
import { ClarificationModal } from './components/ClarificationModal.tsx';

import { LoginView, type AuthStatusInfo, type AuthSuccessPayload } from './components/LoginView.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { SummaryView } from './components/SummaryView.tsx';
import { useOnlineStatus } from './hooks/useOnlineStatus.ts';
import { normalizeItemName } from './shared/kiranaCatalog.ts';
import type {
  AgentRequest,
  AgentResponse,
  ClarificationRequest,
  DayHistoryEntry,
  LanguageCode,
  ShopSettings,
  StockItem,
  StockList,
} from './shared/types.ts';
import {
  DEFAULT_SETTINGS,
  DEMO_SAMPLE_ITEMS,
  appendHistorySnapshot,
  loadActiveListId,
  loadHistory,
  loadLists,
  loadSettings,
  saveActiveListId,
  saveLists,
  saveSettings,
} from './storage/shopStorage.ts';
import { MicrophoneRecorder, isAudioRecordingSupported } from './voice/audioRecorder.ts';
import { playFeedbackBeep } from './voice/tts.ts';

type ScreenView = 'home' | 'summary' | 'settings';

const LANGUAGES: Array<{ code: LanguageCode; label: string }> = [
  { code: 'auto', label: 'Auto' },
  { code: 'hi-IN', label: 'हिन्दी' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
  { code: 'en-IN', label: 'English' },
  { code: 'mr-IN', label: 'मराठी' },
  { code: 'ta-IN', label: 'தமிழ்' },
];

const DEMO_SENTENCES: Array<{ label: string; text: string }> = [
  { label: 'English · Maida over', text: 'Maida is over' },
  { label: 'Hindi · Atta', text: 'Atta khatam ho gaya' },
  { label: 'ಕನ್ನಡ · ಅಕ್ಕಿ', text: 'ಅಕ್ಕಿ ಖಾಲಿ ಆಗಿದೆ' },
  { label: 'Mixed · Maggi + Oil', text: 'Maggi ಮತ್ತೆ ಎಣ್ಣೆ ಖಾಲಿ ಆಯ್ತು' },
  { label: 'Customer asked · Parle-G', text: 'Customer ne Parle-G maanga, nahi hai' },
  { label: 'Evening Summary', text: 'Aaj kya khatam hua?' },
];

export default function App() {
  const [authStatus, setAuthStatus] = useState<AuthStatusInfo | null>(null);
  const [account, enter] = useState<AuthSuccessPayload | null>(null);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (account) return;
    let current = true;
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((status) => {
        if (current) setAuthStatus(status);
      })
      .catch(() => {
        if (current) setAuthStatus({ initialized: false, usesEnvPasscode: false });
      });
    return () => {
      current = false;
    };
  }, [account]);
  function leave(expired = false) {
    setExpired(expired);
    enter(null);
    window.scrollTo(0, 0);
  }
  if (!account)
    return (
      <>
        {expired && (
          <p className="mm-session" role="alert">
            Session expired. Please sign in again.
          </p>
        )}
        <LoginView authStatus={authStatus} onAuthenticated={enter} onEnterDemo={enter} />
      </>
    );
  return <Shop account={account} leave={leave} />;
}

function sampleList(): StockList {
  return {
    id: 'list-today',
    name: 'Demo stock list',
    items: DEMO_SAMPLE_ITEMS.map((row) => ({ ...row })),
    createdAt: new Date().toISOString(),
  };
}

function Shop({ account, leave }: { account: AuthSuccessPayload; leave: (expired?: boolean) => void }) {
  const { session, token: authToken } = account;
  const demo = session.role === 'demo';
  const [screen, setScreen] = useState<ScreenView>('home');
  const [lists, setLists] = useState<StockList[]>(() => (demo ? [sampleList()] : loadLists()));
  const [activeListId, setActiveListId] = useState(() => (demo ? lists[0].id : loadActiveListId(lists)));
  const [settings, setSettings] = useState<ShopSettings>(() => {
    if (demo) return { ...DEFAULT_SETTINGS };
    const stored = loadSettings();
    return { ...stored, ownerPhone: stored.ownerPhone || session.phone || '' };
  });
  const [history, setHistory] = useState<DayHistoryEntry[]>(() => (demo ? [] : loadHistory()));
  const [language, setLanguage] = useState<LanguageCode>(settings.defaultLanguage || 'auto');
  const [examples, showExamples] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [undo, setUndo] = useState<{ item: StockItem; index: number } | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const mounted = useRef(true);
  const released = useRef<number | null>(null);
  const main = useRef<HTMLElement>(null);
  const isOnline = useOnlineStatus();
  const recorderRef = useRef<MicrophoneRecorder | null>(null);
  if (!recorderRef.current) {
    recorderRef.current = new MicrophoneRecorder();
  }
  const micSupported = useMemo(() => isAudioRecordingSupported(), []);

  const [isRecording, setIsRecording] = useState(false);
  const [tapLockedRecording, setTapLockedRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [heardText, setHeardText] = useState('');
  const [isEditingHeard, setIsEditingHeard] = useState(false);
  const [editDraft, setEditDraft] = useState('');

  const [typedInput, setTypedInput] = useState('');

  const [replyText, setReplyText] = useState('');
  const [clarification, setClarification] = useState<ClarificationRequest | null>(null);
  const [summaryShown, setSummaryShown] = useState(false);
  const [pendingClearConfirm, setPendingClearConfirm] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [whatsappMessage, setWhatsappMessage] = useState<string | null>(null);
  const [noticeError, setNoticeError] = useState<string | null>(null);

  const pressStartRef = useRef<number>(0);

  const activeList = useMemo(
    () => lists.find((l) => l.id === activeListId) ?? lists[0],
    [lists, activeListId],
  );
  const items = activeList?.items ?? [];

  const updateActiveListItems = useCallback(
    (updater: StockItem[] | ((prev: StockItem[]) => StockItem[])) => {
      setLists((prevLists) => {
        const targetId = prevLists.some((l) => l.id === activeListId) ? activeListId : prevLists[0]?.id;
        return prevLists.map((list) => {
          if (list.id !== targetId) return list;
          const nextItems = typeof updater === 'function' ? updater(list.items) : updater;
          return { ...list, items: nextItems };
        });
      });
    },
    [activeListId],
  );

  const busy = isRecording || isProcessing || requesting || finishing;
  useEffect(() => {
    if (!demo) saveLists(lists);
  }, [lists, demo]);
  useEffect(() => {
    if (!demo) saveActiveListId(activeListId);
  }, [activeListId, demo]);
  useEffect(() => {
    if (!demo) saveSettings(settings);
  }, [settings, demo]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      recorderRef.current?.abort();
    };
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [screen]);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 6500);
    return () => clearTimeout(timer);
  }, [undo]);
  function clearShare() {
    setWhatsappMessage(null);
    setWhatsappUrl(null);
    setUndo(null);
    setSummaryShown(false);
    setPendingClearConfirm(false);
  }
  const sendToAgent = useCallback(
    async (input: { transcript?: string; audioBase64?: string; audioMimeType?: string }) => {
      const cleanTranscript = input.transcript?.trim() || '';
      const hasAudio = Boolean(input.audioBase64?.trim());
      if (!cleanTranscript && !hasAudio) {
        setNoticeError('Speak or type an item name (e.g. "Maida is over").');
        return;
      }

      if (!navigator.onLine) {
        setNoticeError('You are offline. Voice agent needs internet — you can still add items by hand.');
        return;
      }

      if (cleanTranscript) {
        setHeardText(cleanTranscript);
        setEditDraft(cleanTranscript);
      }
      setNoticeError(null);
      setIsProcessing(true);

      const payload: AgentRequest = {
        transcript: cleanTranscript || undefined,
        audioBase64: input.audioBase64,
        audioMimeType: input.audioMimeType,
        items,
        language,
        settings,
        summaryShown,
        pendingClarification: clarification,
        pendingClearConfirmation: pendingClearConfirm,
      };

      try {
        const res = await fetch('/api/agent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(payload),
        });
        if (res.status === 401) {
          if (mounted.current) leave(true);
          return;
        }
        const data = (await res.json()) as AgentResponse;

        if (!res.ok) {
          setNoticeError(data.error || 'Could not process that note. Please try again.');
          return;
        }
        if (data.heard_transcript) {
          setHeardText(data.heard_transcript);
          setEditDraft(data.heard_transcript);
        }

        if (Array.isArray(data.list)) {
          setUndo(null);
          setWhatsappMessage(null);
          setWhatsappUrl(null);
          updateActiveListItems(data.list);
        }
        if (typeof data.summary_shown === 'boolean') {
          setSummaryShown(data.summary_shown);
        }
        setPendingClearConfirm(Boolean(data.pending_clear_confirmation));

        if (data.clarification) {
          setClarification(data.clarification);
          setReplyText(data.clarification.question);
        } else {
          setClarification(null);
          if (data.reply_text) {
            setReplyText(data.reply_text);
          }
        }

        if (data.whatsapp_url) {
          setWhatsappUrl(data.whatsapp_url);
          setWhatsappMessage(data.whatsapp_message ?? null);
          setScreen('summary');
        } else if (data.summary_shown && !summaryShown) {
          setScreen('summary');
        }

        if (data.error) {
          setNoticeError(data.error);
        }
      } catch {
        setNoticeError('Could not reach the voice agent. Check your connection.');
      } finally {
        setIsProcessing(false);
      }
    },
    [
      leave,
      authToken,
      clarification,
      items,
      language,
      pendingClearConfirm,
      settings,
      summaryShown,
      updateActiveListItems,
    ],
  );

  const stopAndSendRecording = useCallback(async () => {
    setFinishing(true);
    setIsRecording(false);
    setTapLockedRecording(false);
    playFeedbackBeep('stop');
    try {
      const recorded = await recorderRef.current!.stop();
      if (!mounted.current) return;
      await sendToAgent({
        audioBase64: recorded.audioBase64,
        audioMimeType: recorded.audioMimeType,
      });
    } catch (err) {
      setNoticeError(
        err instanceof Error
          ? err.message
          : 'Could not hear clearly. Tap mic and speak again or type below.',
      );
    } finally {
      setFinishing(false);
    }
  }, [sendToAgent]);

  const handleMicPointerDown = async () => {
    if (isProcessing || finishing || requesting) return;
    if (!micSupported) {
      setNoticeError('Microphone recording is not supported in this browser. Use the type box below.');
      return;
    }

    if (isRecording) {
      await stopAndSendRecording();
      return;
    }

    setIsEditingHeard(false);
    setNoticeError(null);
    setHeardText('');
    pressStartRef.current = Date.now();
    released.current = null;
    setRequesting(true);

    try {
      await recorderRef.current!.start();
      if (!mounted.current) {
        recorderRef.current?.abort();
        return;
      }
      if (released.current !== null && released.current >= 450) {
        recorderRef.current?.abort();
        setNoticeError('Tap the mic again now that access is allowed.');
        return;
      }
      setIsRecording(true);
      setTapLockedRecording(released.current !== null);
      playFeedbackBeep('start');
    } catch {
      setIsRecording(false);

      setNoticeError('Microphone permission blocked. Allow mic access or type below.');
    } finally {
      setRequesting(false);
    }
  };

  const handleMicPointerUp = async () => {
    released.current = Date.now() - pressStartRef.current;
    if (!isRecording || tapLockedRecording) return;
    const heldMs = Date.now() - pressStartRef.current;
    if (heldMs >= 450) {
      await stopAndSendRecording();
    } else {
      // Quick tap keeps recording open until user taps the mic button again to send
      setTapLockedRecording(true);
    }
  };

  const handleCancelRecording = () => {
    released.current = Infinity;
    recorderRef.current?.abort();
    setIsRecording(false);
    setTapLockedRecording(false);
  };

  function handleSwitchList(id: string) {
    setActiveListId(id);
    clearShare();
    setHeardText('');
    setTypedInput('');
    setIsEditingHeard(false);
    setReplyText('');
    setClarification(null);
    setNoticeError(null);
  }
  function createList(name: string, rows: StockItem[] = []) {
    const next = {
      name,
      items: rows,
      id: 'list-' + (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)),
      createdAt: new Date().toISOString(),
    };
    setLists((prev) => [next, ...prev]);
    handleSwitchList(next.id);
  }
  function deleteList() {
    if (activeList.id === 'list-today' || lists.length < 2) return;
    const next = lists.filter((list) => list.id !== activeList.id);
    setLists(next);
    handleSwitchList(next[0].id);
  }
  function addItem(raw: string, unit: string, quantity?: number) {
    const name = normalizeItemName(raw);
    if (!name) return;
    clearShare();
    setNoticeError(null);
    const now = new Date().toISOString();
    const found = items.find((row) => row.name.toLowerCase() === name.toLowerCase());
    if (found) {
      updateActiveListItems((rows) =>
        rows.map((row) =>
          row.id === found.id
            ? {
                ...row,
                asked_count: row.asked_count + 1,
                quantity: quantity ?? row.quantity,
                unit: quantity ? unit : row.unit || unit,
                updatedAt: now,
              }
            : row,
        ),
      );
      setReplyText(`${name} · requested ${found.asked_count + 1} times`);
    } else {
      updateActiveListItems((rows) => [
        {
          id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
          name,
          quantity,
          unit,
          reason: 'out_of_stock',
          asked_count: 1,
          updatedAt: now,
        },
        ...rows,
      ]);
      setHeardText('');
      setReplyText(`${name} added to ${activeList.name}.`);
    }
  }
  const handleDemoSentence = (text: string) => {
    setHeardText(text);
    setEditDraft(text);
    setIsEditingHeard(false);
    showExamples(false);
    sendToAgent({ transcript: text });
  };

  const handleEditOpen = () => {
    setEditDraft(heardText);
    setIsEditingHeard(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    setIsEditingHeard(false);
    setHeardText(trimmed);
    sendToAgent({ transcript: trimmed });
  };

  const handlePhirSeBolo = () => {
    setHeardText('');
    setIsEditingHeard(false);
    setReplyText('Tap or hold the mic and speak again.');
  };

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = typedInput.trim();
    if (!val) return;
    setHeardText(val);
    setTypedInput('');
    sendToAgent({ transcript: val });
  };

  const adjustItemQuantity = (id: string, delta: number) => {
    clearShare();
    updateActiveListItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const current = it.quantity ?? 0;
        const next = Math.max(1, Number((current + delta).toFixed(3)));
        return {
          ...it,
          quantity: next,
          unit: it.unit || 'packet',
          updatedAt: new Date().toISOString(),
        };
      }),
    );
  };

  const removeItemById = (id: string) => {
    clearShare();
    const index = items.findIndex((row) => row.id === id);
    if (index >= 0) setUndo({ item: items[index], index });
    setReplyText('');
    updateActiveListItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleOpenSummary = () => {
    setSummaryShown(true);
    setWhatsappUrl(null);
    setWhatsappMessage(null);
    setScreen('summary');
  };

  function snapshot() {
    if (!items.length) return;
    if (!demo) setHistory(appendHistorySnapshot(items, activeList.name));
    else
      setHistory((prev) =>
        [{ date: new Date().toISOString().slice(0, 10), items, listName: activeList.name }, ...prev].slice(
          0,
          20,
        ),
      );
  }
  function clearList() {
    snapshot();
    handleSwitchList(activeList.id);
    updateActiveListItems([]);
    setScreen('home');
  }
  function savePreferences(next: ShopSettings) {
    setSettings(next);
    if (next.defaultLanguage !== settings.defaultLanguage) setLanguage(next.defaultLanguage);
  }
  function resetDemo() {
    setLists([sampleList()]);
    handleSwitchList('list-today');
    setConfirmReset(false);
  }
  const handleClarificationSelect = (option: string) => {
    setClarification(null);
    const followUp = `${option} is over`;
    setHeardText(followUp);
    sendToAgent({ transcript: followUp });
  };

  const working = finishing || isProcessing;
  const title = demo ? 'Demo shop' : session.shopName || 'My shop';
  const navigation = [
    { id: 'home', label: 'Counter', icon: Store },
    { id: 'summary', label: 'Summary', icon: ClipboardList },
    { id: 'settings', label: 'Settings', icon: Settings },
  ] as const;
  return (
    <div className="mm-app">
      <header className="mm-appbar">
        <button onClick={() => setScreen('home')} disabled={busy} aria-label="Maal Mangao home">
          <Wordmark />
        </button>
        <div className="mm-identity">
          <span className="mm-shop-name" title={title}>
            {title}
          </span>
          {demo ? (
            <button className="mm-sign" disabled={busy} onClick={() => leave()}>
              Sign in <LogOut />
            </button>
          ) : (
            <button
              className="mm-icon"
              aria-label="Sign out"
              title="Sign out"
              disabled={busy}
              onClick={() => leave()}
            >
              <LogOut />
            </button>
          )}
        </div>
      </header>
      <div className="mm-body">
        <aside className="mm-rail">
          <nav aria-label="Primary navigation">
            {navigation.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                disabled={busy}
                aria-current={screen === id ? 'page' : undefined}
                onClick={() => (id === 'summary' ? handleOpenSummary() : setScreen(id))}
              >
                <Icon />
                <span>{label}</span>
                {id === 'summary' && items.length > 0 && <small>{items.length}</small>}
              </button>
            ))}
          </nav>
          <div className="mm-saved">
            <PWAInstallButton />
            <p>{demo ? 'Demo lists reset when you leave.' : 'Stock notes are stored on this device.'}</p>
          </div>
        </aside>
        <main ref={main} tabIndex={-1}>
          {!isOnline && (
            <div role="status" className="mm-offline">
              <WifiOff />
              Offline · The catalog and manual entry still work.
            </div>
          )}
          {screen === 'home' && (
            <>
              <div className="mm-page-head">
                <h1>Stock counter</h1>
                <div>
                  {demo && (
                    <button className="mm-link" disabled={busy} onClick={() => setConfirmReset(true)}>
                      <RotateCcw />
                      Reset demo
                    </button>
                  )}
                </div>
              </div>
              <div className="mm-counter">
                <div className="mm-capture">
                  <section className="mm-voice" data-recording={isRecording}>
                    <div className="mm-voice-head">
                      <label>
                        <Languages />
                        <select
                          aria-label="Voice language"
                          disabled={busy}
                          value={language}
                          onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                        >
                          {LANGUAGES.map((lang) => (
                            <option key={lang.code} value={lang.code}>
                              {lang.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button disabled={busy} onClick={() => showExamples(true)}>
                        <BookOpen />
                        Examples
                      </button>
                    </div>
                    <div className="mm-wave">
                      {[-1, 1].map((side) => (
                        <span key={side} aria-hidden="true">
                          {[6, 14, 22, 10, 28, 39, 19, 13, 34, 54, 33, 22, 10, 32, 46, 21, 13, 23].map(
                            (n, i) => (
                              <i
                                style={{ height: n, animationDelay: `-${((i * 13) % 10) / 10}s` }}
                                key={i}
                              />
                            ),
                          )}
                        </span>
                      ))}
                      <button
                        className="mm-mic"
                        aria-label={isRecording ? 'Stop and send voice' : 'Tap or hold and speak'}
                        disabled={working || !isOnline || !micSupported}
                        aria-pressed={isRecording}
                        aria-busy={working || requesting}
                        onPointerDown={(event) => {
                          if (event.button !== 0 || !event.isPrimary) return;
                          event.currentTarget.setPointerCapture(event.pointerId);
                          void handleMicPointerDown();
                        }}
                        onPointerUp={(e) => {
                          if (e.button === 0 && e.isPrimary) void handleMicPointerUp();
                        }}
                        onPointerCancel={handleCancelRecording}
                        onContextMenu={(e) => e.preventDefault()}
                        onClick={(e) => {
                          if (e.detail === 0) void handleMicPointerDown();
                        }}
                      >
                        {working || requesting ? (
                          <LoaderCircle className="mm-spin" />
                        ) : isRecording ? (
                          <Square fill="currentColor" />
                        ) : (
                          <Mic />
                        )}
                      </button>
                    </div>
                    <h2 role="status">
                      {!isOnline
                        ? 'Voice is offline'
                        : !micSupported
                          ? 'Type a stock note'
                          : requesting
                            ? 'Allow microphone access'
                            : working
                              ? 'Updating your list…'
                              : isRecording
                                ? 'Listening…'
                                : 'Tap or hold to speak'}
                    </h2>
                    <p>
                      {isRecording
                        ? tapLockedRecording
                          ? 'Tap again to send'
                          : 'Release to send'
                        : !isOnline
                          ? 'Add items by hand below.'
                          : !micSupported
                            ? 'Voice is unavailable in this browser.'
                            : 'Try “Atta khatam ho gaya”'}
                    </p>
                    {isRecording || requesting ? (
                      <button className="mm-cancel" onClick={handleCancelRecording}>
                        <X />
                        Cancel recording
                      </button>
                    ) : (
                      <form className="mm-type" onSubmit={handleTypedSubmit}>
                        <input
                          value={typedInput}
                          disabled={working || !isOnline}
                          aria-label="Type a stock note"
                          onChange={(e) => setTypedInput(e.target.value)}
                          placeholder="Or type what’s running low…"
                        />
                        <button
                          aria-label="Send typed message"
                          disabled={!typedInput.trim() || working || !isOnline}
                        >
                          <ArrowUp />
                        </button>
                      </form>
                    )}
                  </section>
                  {noticeError && (
                    <p className="mm-error" role="alert">
                      {noticeError}
                    </p>
                  )}
                  {(heardText || replyText || isEditingHeard) && (
                    <div className="mm-heard">
                      {isEditingHeard ? (
                        <form className="mm-fields" onSubmit={handleEditSubmit}>
                          <label>
                            Edit note
                            <input
                              autoFocus
                              value={editDraft}
                              onChange={(e) => setEditDraft(e.target.value)}
                            />
                          </label>
                          <div className="mm-pair">
                            <button
                              type="button"
                              className="mm-soft"
                              onClick={() => setIsEditingHeard(false)}
                            >
                              Cancel
                            </button>
                            <button className="mm-solid" disabled={busy || !isOnline || !editDraft.trim()}>
                              <Check />
                              Send
                            </button>
                          </div>
                        </form>
                      ) : (
                        heardText && (
                          <div>
                            <span>“{heardText}”</span>
                            <button
                              className="mm-icon"
                              aria-label="Edit note"
                              disabled={busy}
                              onClick={handleEditOpen}
                            >
                              <Edit3 />
                            </button>
                            <button
                              className="mm-icon"
                              disabled={busy}
                              aria-label="Try speaking again"
                              onClick={handlePhirSeBolo}
                            >
                              <RotateCcw />
                            </button>
                          </div>
                        )
                      )}
                      {replyText && <p role="status">{replyText}</p>}
                    </div>
                  )}
                  <div className="mm-shortcuts">
                    <h2>Try a phrase</h2>
                    {DEMO_SENTENCES.slice(0, 3).map((d) => (
                      <button
                        key={d.text}
                        disabled={busy || !isOnline}
                        onClick={() => handleDemoSentence(d.text)}
                      >
                        {d.text}
                        <ArrowUp />
                      </button>
                    ))}
                  </div>
                </div>
                <StockDesk
                  key={activeList.id}
                  lists={lists}
                  active={activeList}
                  locked={busy}
                  switchList={handleSwitchList}
                  create={createList}
                  drop={deleteList}
                  add={addItem}
                  adjust={adjustItemQuantity}
                  remove={removeItemById}
                  review={handleOpenSummary}
                />
              </div>
              {undo && (
                <div className="mm-undo" role="status">
                  <span>{undo.item.name} removed</span>
                  <button
                    disabled={busy}
                    onClick={() => {
                      updateActiveListItems((rows) => [
                        ...rows.slice(0, undo.index),
                        undo.item,
                        ...rows.slice(undo.index),
                      ]);
                      setUndo(null);
                    }}
                  >
                    Undo
                  </button>
                </div>
              )}
            </>
          )}
          {screen === 'summary' && (
            <SummaryView
              items={items}
              listName={activeList.name}
              settings={settings}
              authToken={authToken}
              onEditLine={(id, quantity, unit) => {
                updateActiveListItems((rows) =>
                  rows.map((row) =>
                    row.id === id ? { ...row, quantity, unit, updatedAt: new Date().toISOString() } : row,
                  ),
                );
                clearShare();
              }}
              whatsappUrlOverride={whatsappUrl}
              whatsappMessageOverride={whatsappMessage}
              onUpdateSettings={(next) => {
                savePreferences(next);
                setWhatsappUrl(null);
                setWhatsappMessage(null);
              }}
              onBack={() => setScreen('home')}
              onOpenSettings={() => setScreen('settings')}
              onClearList={clearList}
              onMarkSent={snapshot}
            />
          )}
          {screen === 'settings' && (
            <SettingsView
              settings={settings}
              history={history}
              onSave={savePreferences}
              onBack={() => setScreen('home')}
              demo={demo}
            />
          )}
        </main>
      </div>
      {examples && (
        <Sheet title="Try a stock note" close={() => showExamples(false)}>
          <p className="mm-muted">Choose a phrase to send it to your active list.</p>
          <div className="mm-list-menu">
            {DEMO_SENTENCES.map((d) => (
              <button key={d.text} disabled={busy || !isOnline} onClick={() => handleDemoSentence(d.text)}>
                <span>
                  <small>{d.label}</small>
                  {d.text}
                </span>
                <ArrowUp />
              </button>
            ))}
          </div>
          {!demo && (
            <button
              className="mm-solid mm-wide"
              onClick={() => {
                createList('Sample stock', sampleList().items);
                showExamples(false);
              }}
            >
              Create sample list
            </button>
          )}
        </Sheet>
      )}
      {confirmReset && (
        <Sheet title="Reset the demo?" close={() => setConfirmReset(false)}>
          <p>Replace your demo lists with the original ten items?</p>
          <div className="mm-pair">
            <button className="mm-soft" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
            <button className="mm-solid" onClick={resetDemo}>
              Reset demo
            </button>
          </div>
        </Sheet>
      )}
      {clarification && (
        <ClarificationModal
          clarification={clarification}
          isBusy={isProcessing}
          onSelectOption={handleClarificationSelect}
          onDismiss={() => setClarification(null)}
        />
      )}
    </div>
  );
}
