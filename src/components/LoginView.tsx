import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, Phone, Play, Store, UserPlus } from 'lucide-react';
import './LoginView.css';
import { tote, Wordmark } from './ShopUI.tsx';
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
  const [reveal, setReveal] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 800px)');
    const reset = () => setReveal(false);
    query.addEventListener('change', reset);
    return () => query.removeEventListener('change', reset);
  }, []);
  const formTitle = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!userPickedTab && authStatus) {
      setActiveTab(authStatus.initialized ? 'signin' : 'signup');
    }
  }, [authStatus, userPickedTab]);

  const handleSelectTab = (tab: AuthTab) => {
    setReveal(false);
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

  const SwitchIcon = isSignUp ? KeyRound : UserPlus;

  return (
    <main className="shop-login" data-signup={isSignUp}>
      <div className="mm-login-art">
        <Wordmark />
        <div className="mm-display">
          <img src={tote} alt="" />
          <span aria-hidden="true" />
          <i aria-hidden="true" />
        </div>
      </div>
      <div className="shop-login__card">
        <aside className="shop-login__art">
          <Store aria-hidden="true" size={30} strokeWidth={2.5} />
          <div>
            <p>Maal Mangao</p>
            <h2>Turn quick stock notes into a WhatsApp order for your supplier.</h2>
          </div>
        </aside>

        <section className="shop-login__panel">
          <div className="shop-login__fields">
            <div className="shop-login__install">
              <PWAInstallButton />
            </div>
            <form onSubmit={handleAuthSubmit}>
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
                  <Store className="mm-field-icon" size={17} aria-hidden="true" />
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
                <Phone className="mm-field-icon" size={17} aria-hidden="true" />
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
                <KeyRound className="mm-field-icon" size={17} aria-hidden="true" />
                <input
                  id="login-passcode"
                  type={reveal ? 'text' : 'password'}
                  required
                  minLength={4}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  placeholder="∗ ∗ ∗ ∗ ∗ ∗ ∗"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                />
              </label>
              <div className="mm-reveal-wrap">
                <button
                  type="button"
                  aria-label={reveal ? 'Hide passcode' : 'Show passcode'}
                  onClick={() => setReveal(!reveal)}
                >
                  {reveal ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {isSignUp && (
                <label htmlFor="login-confirm-passcode">
                  Confirm passcode
                  <KeyRound className="mm-field-icon" size={17} aria-hidden="true" />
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
                <ArrowRight size={19} className="mm-login-arrow" aria-hidden="true" />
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
                <span className="mm-desktop-demo">{demoLoading ? 'Opening demo…' : 'Demo Page'}</span>
                <span className="mm-mobile-demo">{demoLoading ? 'Opening demo…' : 'Try the demo'}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSelectTab(isSignUp ? 'signin' : 'signup')}
              >
                <span aria-hidden="true" className="mm-mobile-demo">
                  {isSignUp ? 'Already registered?' : 'New here?'}
                </span>
                <SwitchIcon size={18} aria-hidden="true" />
                {isSignUp ? 'Sign In' : 'Create account'}
              </button>
            </div>
            <p className="shop-login__note">Stock notes stay on this device.</p>
          </div>
        </section>
      </div>
    </main>
  );
};
