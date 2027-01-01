import { PWAInstallButton } from './PWAInstallButton.tsx';
import React, { useState } from 'react';
import { ArrowLeft, Check, History, Store, Truck } from 'lucide-react';
import type { DayHistoryEntry, LanguageCode, ShopSettings } from '../shared/types.ts';

interface SettingsViewProps {
  settings: ShopSettings;
  history: DayHistoryEntry[];
  demo: boolean;
  onSave: (next: ShopSettings) => void;
  onBack: () => void;
}

const LANGUAGE_OPTIONS: Array<{ value: LanguageCode; label: string }> = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'hi-IN', label: 'Hindi · हिन्दी' },
  { value: 'kn-IN', label: 'Kannada · ಕನ್ನಡ' },
  { value: 'en-IN', label: 'English (India)' },
  { value: 'mr-IN', label: 'Marathi (मराठी)' },
  { value: 'ta-IN', label: 'Tamil (தமிழ்)' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, history, demo, onSave, onBack }) => {
  const [form, setForm] = useState<ShopSettings>(settings);
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ownerPhone: form.ownerPhone.trim(),
      supplierName: form.supplierName.trim(),
      supplierPhone: form.supplierPhone.trim(),
      defaultLanguage: form.defaultLanguage,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  return (
    <>
      <div className="mm-page-head">
        <h1>Shop settings</h1>
        <button className="mm-link" onClick={onBack}>
          <ArrowLeft />
          Counter
        </button>
      </div>
      <div className="mm-settings">
        <form className="mm-fields" onSubmit={handleSubmit} onChange={() => setSaved(false)}>
          <fieldset>
            <h2>
              <Store />
              Your shop
            </h2>
            <label>
              Owner WhatsApp number
              <input
                id="owner-phone"
                type="tel"
                value={form.ownerPhone}
                onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
                placeholder="Phone number"
              />
            </label>
            <label>
              Default voice language
              <select
                id="default-language"
                value={form.defaultLanguage}
                onChange={(e) => setForm({ ...form, defaultLanguage: e.target.value as LanguageCode })}
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
          <fieldset>
            <h2>
              <Truck />
              Supplier details
            </h2>
            <label>
              Supplier name
              <input
                id="supplier-name"
                type="text"
                placeholder="Wholesaler or distributor"
                value={form.supplierName}
                onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
              />
            </label>
            <label>
              Supplier WhatsApp number
              <input
                id="supplier-phone"
                type="tel"
                value={form.supplierPhone}
                onChange={(e) => setForm({ ...form, supplierPhone: e.target.value })}
                placeholder="Phone number"
              />
            </label>
          </fieldset>
          <p className="mm-muted">
            {demo ? 'Demo settings reset when you leave.' : 'Your preferences are saved on this device.'}
          </p>
          <button className="mm-solid" type="submit" aria-live="polite">
            {saved ? (
              <>
                <Check />
                Settings saved
              </>
            ) : (
              'Save settings'
            )}
          </button>
          <div className="mm-mobile-install">
            <PWAInstallButton />
          </div>
        </form>
        <section className="mm-history">
          <h2>
            <History />
            Order history
          </h2>
          {!history.length ? (
            <p className="mm-muted">Lists you clear or open in WhatsApp will appear here.</p>
          ) : (
            history.map((entry, index) => (
              <details key={entry.date + index}>
                <summary>
                  <span>
                    {entry.listName || 'Stock list'}
                    <small>
                      {entry.date} · {entry.items.length} items
                    </small>
                  </span>
                </summary>
                <ul>
                  {entry.items.map((item) => (
                    <li key={item.id}>
                      <span>{item.name}</span>
                      <b>{item.quantity ? `${item.quantity} ${item.unit || ''}` : 'To confirm'}</b>
                    </li>
                  ))}
                </ul>
              </details>
            ))
          )}
        </section>
      </div>
    </>
  );
};
