import { useState, useEffect } from 'react';
import { BRAND_INFO } from '../data/products';
import { useOrder } from '../context/OrderContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import './PwaInstallPrompt.css';

const DISMISS_KEY = 'sc_pwa_install_dismissed';

const isRunningStandalone = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
};

const isIosSafariBrowser = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isWebkit = /WebKit/i.test(ua);
  const isOtherIosBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
  return isIos && isWebkit && !isOtherIosBrowser;
};

const PwaInstallPrompt = () => {
  const { totalItemsCount } = useOrder();
  const isOnline = useOnlineStatus();

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => isRunningStandalone());
  const [isDismissed, setIsDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [isIosSafari] = useState(() => isIosSafariBrowser());
  const [showIosSteps, setShowIosSteps] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // Ignore storage failures
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult?.outcome === 'accepted') {
        setIsInstalled(true);
      }
    } catch {
      // Ignore prompt errors
    }
    setDeferredPrompt(null);
  };

  const canShowInstallBanner =
    !isInstalled &&
    !isDismissed &&
    totalItemsCount === 0 &&
    (Boolean(deferredPrompt) || isIosSafari);

  return (
    <>
      {/* Honest Offline Indicator */}
      {!isOnline && (
        <div className="pwa-offline-toast" role="status" aria-live="polite">
          <span className="pwa-offline-dot" aria-hidden="true"></span>
          <span>
            You are offline. Viewing cached menu — reconnect to send WhatsApp orders.
          </span>
        </div>
      )}

      {/* Unobtrusive Install Prompt */}
      {canShowInstallBanner && (
        <div className="pwa-install-banner" role="region" aria-label="Install Sweet Cravings App">
          <div className="pwa-install-main">
            <img
              src="/pwa-192x192.png"
              alt="Sweet Cravings App Icon"
              className="pwa-install-icon"
              width="42"
              height="42"
            />
            <div className="pwa-install-copy">
              <strong className="pwa-install-title">Install {BRAND_INFO.name}</strong>
              <p className="pwa-install-sub">
                {deferredPrompt
                  ? 'Add to your home screen for quick menu access.'
                  : 'Save to your iPhone or iPad Home Screen via Safari.'}
              </p>
            </div>
            <div className="pwa-install-actions">
              {deferredPrompt ? (
                <button
                  type="button"
                  className="btn btn-primary pwa-install-btn"
                  onClick={handleInstallClick}
                >
                  Install
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary pwa-install-btn"
                  onClick={() => setShowIosSteps((prev) => !prev)}
                >
                  {showIosSteps ? 'Hide Steps' : 'How to Add'}
                </button>
              )}
              <button
                type="button"
                className="pwa-dismiss-btn"
                onClick={handleDismiss}
                aria-label="Dismiss install prompt"
                title="Dismiss"
              >
                ✕
              </button>
            </div>
          </div>

          {!deferredPrompt && isIosSafari && showIosSteps && (
            <div className="pwa-ios-steps">
              <p>
                1. Tap the <strong>Share</strong> icon (square with upward arrow) in Safari&apos;s toolbar.
              </p>
              <p>
                2. Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>, then tap <strong>Add</strong>.
              </p>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default PwaInstallPrompt;
