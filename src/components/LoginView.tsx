import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, KeyRound, Play, Store, UserPlus } from 'lucide-react';
import './LoginView.css';
import { PWAInstallButton } from './PWAInstallButton.tsx';

export interface AuthStatusInfo {
  initialized: boolean;
  usesEnvPasscode: boolean;
  userCount?: number;
}

export interface AuthSuccessPayload {
  token: string;
  session: {
    role: 'owner' | 'demo';
    shopName: string;
    phone: string;
  };
}

interface LoginViewProps {
  authStatus: AuthStatusInfo | null;
  onAuthenticated: (payload: AuthSuccessPayload) => void;
  onEnterDemo: (payload: AuthSuccessPayload) => void;
}

type AuthTab = 'signin' | 'signup';

export const LoginView: React.FC<LoginViewProps> = ({ authStatus, onAuthenticated, onEnterDemo }) => {
  const [activeTab, setActiveTab] = useState<AuthTab>('signin');
  const [userPickedTab, setUserPickedTab] = useState(false);

  const [shopName, setShopName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const formTitle = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!userPickedTab && authStatus) {
      setActiveTab(authStatus.initialized ? 'signin' : 'signup');
    }
  }, [authStatus, userPickedTab]);

  const handleSelectTab = (tab: AuthTab) => {
    setShowPhoneForm(true);
    setUserPickedTab(true);
    setActiveTab(tab);
    setErrorMsg(null);
    requestAnimationFrame(() => formTitle.current?.focus());
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (activeTab === 'signup') {
      if (passcode.trim() !== confirmPasscode.trim()) {
        setErrorMsg('Passcodes do not match. Please re-enter.');
        return;
      }
    }

    setSubmitting(true);

    try {
      const endpoint = activeTab === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        activeTab === 'signup'
          ? { shopName, identifier, passcode, confirmPasscode }
          : { identifier, passcode };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.error ||
            (activeTab === 'signup'
              ? 'Could not create account. Please check your details.'
              : 'Could not sign in. Please check your details.'),
        );
        return;
      }
      onAuthenticated(data as AuthSuccessPayload);
    } catch {
      setErrorMsg('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDemo = async () => {
    setErrorMsg(null);
    setDemoLoading(true);
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setErrorMsg('Could not open demo page. Please try again.');
        return;
      }
      onEnterDemo(data as AuthSuccessPayload);
    } catch {
      setErrorMsg('Network error while starting demo.');
    } finally {
      setDemoLoading(false);
    }
  };

  const isSignUp = activeTab === 'signup';

  const busy = submitting || demoLoading;
  const AuthIcon = isSignUp ? UserPlus : KeyRound;
  const SwitchIcon = isSignUp ? KeyRound : UserPlus;

  return (
    <main className="shop-login">
      <div className="shop-login__card">
        <aside className="shop-login__art">
          <Store aria-hidden="true" size={30} strokeWidth={2.5} />
          <div>
            <p>Maal Mangao</p>
            <h2>Turn quick stock notes into a WhatsApp order for your supplier.</h2>
          </div>
        </aside>

        <section className="shop-login__panel" data-show-form={showPhoneForm}>
          <div className="shop-login__fields">
            <div className="shop-login__phone-head">
              {showPhoneForm ? (
                <button
                  type="button"
                  disabled={busy}
                  aria-label="Back to account options"
                  onClick={() => {
                    setErrorMsg(null);
                    setShowPhoneForm(false);
                  }}
                >
                  <ArrowLeft aria-hidden="true" />
                </button>
              ) : (
                <Store size={36} aria-hidden="true" strokeWidth={2.2} />
              )}
            </div>
            <div className="shop-login__install">
              <PWAInstallButton />
            </div>
            <div className="shop-login__welcome">
              <h1>Get started</h1>
              <p>Use Maal Mangao to turn stock notes into a WhatsApp order for your supplier.</p>
              <button
                type="button"
                className="shop-login__primary"
                disabled={busy || !authStatus}
                onClick={() => handleSelectTab(activeTab)}
              >
                <AuthIcon size={19} aria-hidden="true" />
                {isSignUp ? 'Create shop account' : 'Sign In'}
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} onFocus={() => setShowPhoneForm(true)}>
              <h1 ref={formTitle} tabIndex={-1} className="outline-none">
                {isSignUp ? 'Set up your shop' : 'Welcome back!'}
              </h1>
              <p>
                {isSignUp
                  ? 'Create an account to start your stock list.'
                  : 'Manage your stock notes and supplier orders.'}
              </p>

              {isSignUp && (
                <label htmlFor="login-shop-name">
                  Shop name
                  <input
                    id="login-shop-name"
                    type="text"
                    autoComplete="organization"
                    required
                    minLength={2}
                    placeholder="Sri Lakshmi Kirana"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                  />
                </label>
              )}
              <label htmlFor="login-identifier">
                Phone number or username
                {!isSignUp && authStatus?.usesEnvPasscode && <span> (optional for shop key)</span>}
                <input
                  id="login-identifier"
                  type="text"
                  required={isSignUp}
                  autoComplete="username"
                  placeholder="9845012345 or ramesh"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </label>
              <label htmlFor="login-passcode">
                {isSignUp ? 'Create passcode (4+ characters)' : 'Passcode'}
                <input
                  id="login-passcode"
                  type="password"
                  required
                  minLength={4}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  placeholder="∗ ∗ ∗ ∗ ∗ ∗ ∗"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                />
              </label>
              {isSignUp && (
                <label htmlFor="login-confirm-passcode">
                  Confirm passcode
                  <input
                    id="login-confirm-passcode"
                    type="password"
                    required
                    minLength={4}
                    autoComplete="new-password"
                    placeholder="Re-enter passcode"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                  />
                </label>
              )}
              <button type="submit" className="shop-login__primary" disabled={busy || !authStatus}>
                {submitting ? 'Please wait…' : isSignUp ? 'Create shop account' : 'Sign In'}
              </button>
              <div aria-hidden="true" className="shop-login__divider">
                or
              </div>
            </form>

            {errorMsg && (
              <p className="shop-login__error" role="alert">
                {errorMsg}
              </p>
            )}
            <div className="shop-login__alternatives">
              <button type="button" onClick={handleOpenDemo} disabled={busy}>
                <Play size={17} fill="currentColor" aria-hidden="true" />
                {demoLoading ? 'Opening demo…' : 'Demo Page'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSelectTab(isSignUp ? 'signin' : 'signup')}
              >
                <SwitchIcon size={18} aria-hidden="true" />
                {isSignUp ? 'Sign In' : 'Create account'}
              </button>
            </div>
            <p className="shop-login__note">
              Your stock notes stay <strong>on this device.</strong>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
};
