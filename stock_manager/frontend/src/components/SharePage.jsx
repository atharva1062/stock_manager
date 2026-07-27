import React, { useState, useEffect, useCallback } from 'react';
import '../styles/share.css';

const QR_API = (url) =>
  `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(url)}&bgcolor=0f172a&color=a5b4fc&margin=14&qzone=1`;

// ─── Copy Button ──────────────────────────────────────────────────────────────
const CopyBtn = ({ text, id }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <button id={id} className={`copy-btn ${copied ? 'copied' : ''}`} onClick={handleCopy}>
      {copied ? (
        <>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
          Copied!
        </>
      ) : (
        <>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          Copy
        </>
      )}
    </button>
  );
};

// ─── QR Card ──────────────────────────────────────────────────────────────────
const QrCard = ({ url, label, badge }) => {
  const [qrFailed, setQrFailed] = useState(false);

  return (
    <div className="qr-card">
      {badge && <span className="qr-badge">{badge}</span>}
      <div className="qr-wrapper">
        {!qrFailed ? (
          <img
            src={QR_API(url)}
            alt={`QR code for ${label}`}
            className="qr-image"
            onError={() => setQrFailed(true)}
          />
        ) : (
          <div className="qr-fallback">
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="1.5">
              <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
            </svg>
            <p>Needs internet<br />to generate QR</p>
          </div>
        )}
      </div>
      <p className="qr-label">{label}</p>
      <p className="qr-hint">Scan with your phone camera</p>
    </div>
  );
};

// ─── Main SharePage Component ─────────────────────────────────────────────────
const SharePage = () => {
  const [tunnelData, setTunnelData] = useState(null);
  const [loadingTunnel, setLoadingTunnel] = useState(true);
  const [activeQr, setActiveQr] = useState('public'); // 'public' | 'local'
  const [offlineStatus, setOfflineStatus] = useState(navigator.onLine ? 'online' : 'offline');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);

  // ── Fetch tunnel info from backend ──
  const fetchTunnelUrl = useCallback(async () => {
    setLoadingTunnel(true);
    try {
      const res = await fetch('/api/tunnel-url');
      const data = await res.json();
      setTunnelData(data);
    } catch {
      // backend unreachable — build local URL from window.location
      const host = window.location.hostname;
      const port = window.location.port;
      setTunnelData({
        publicUrl: null,
        localUrl: `http://${host}${port ? ':' + port : ''}`,
        mode: 'local',
      });
    } finally {
      setLoadingTunnel(false);
    }
  }, []);

  useEffect(() => {
    fetchTunnelUrl();

    // Auto-refresh every 15s (in case tunnel starts after page load)
    const interval = setInterval(fetchTunnelUrl, 15000);

    // Network status
    const handleOnline  = () => setOfflineStatus('online');
    const handleOffline = () => setOfflineStatus('offline');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // PWA install prompt
    const handleInstallPrompt = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    if (window.matchMedia('(display-mode: standalone)').matches) setIsInstalled(true);
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
    };
  }, [fetchTunnelUrl]);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setInstallPrompt(null);
    }
  };

  const publicUrl = tunnelData?.publicUrl || null;
  const localUrl  = tunnelData?.localUrl  || window.location.origin;
  const isPublicMode = !!publicUrl;

  // Determine which URL to show for the active QR tab
  const displayedQrUrl = activeQr === 'public' && publicUrl ? publicUrl : localUrl;

  return (
    <div className="share-page">

      {/* ── Page Header ── */}
      <div className="share-header">
        <div className="share-icon-wrap">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
        </div>
        <div>
          <h1 className="share-title">Share &amp; Access / शेअर करा</h1>
          <p className="share-subtitle">Open StockManager Pro from any device, anywhere / कोणत्याही डिव्हाइसवरून उघडा</p>
        </div>
        <button
          id="refresh-tunnel-btn"
          className="refresh-btn"
          onClick={fetchTunnelUrl}
          title="Refresh tunnel info"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
        </button>
      </div>

      {/* ── Connection Status ── */}
      <div className={`status-bar ${offlineStatus}`}>
        <span className="status-dot" />
        <span>
          {offlineStatus === 'online'
            ? 'Connected — Syncing with server / कनेक्टेड - सर्व्हरशी सिंक होत आहे'
            : 'Offline — Showing cached data / ऑफलाइन - कॅश केलेला डेटा दाखवत आहे'}
        </span>
      </div>

      {/* ── Tunnel Status Banner ── */}
      {!loadingTunnel && (
        <div className={`tunnel-banner ${isPublicMode ? 'active' : 'inactive'}`}>
          {isPublicMode ? (
            <>
              <span className="tunnel-dot" />
              <span>
                <strong>Public tunnel active / इंटरनेट लिंक सुरू आहे</strong> — Accessible worldwide
              </span>
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>
                <strong>Local network only / फक्त स्थानिक वाय-फाय वर</strong> — Run{' '}
                <code className="inline-code">npm run public</code> to enable internet sharing
              </span>
            </>
          )}
        </div>
      )}

      <div className="share-layout">

        {/* ── Left: QR Code ── */}
        <div className="share-left">
          {publicUrl && (
            <div className="qr-tabs">
              <button
                id="qr-tab-public"
                className={`qr-tab ${activeQr === 'public' ? 'active' : ''}`}
                onClick={() => setActiveQr('public')}
              >
                🌐 Public / इंटरनेट
              </button>
              <button
                id="qr-tab-local"
                className={`qr-tab ${activeQr === 'local' ? 'active' : ''}`}
                onClick={() => setActiveQr('local')}
              >
                📡 Local / वाय-फाय
              </button>
            </div>
          )}

          {loadingTunnel ? (
            <div className="qr-loading">
              <div className="spinner-sm" />
              <p>Fetching share info...</p>
            </div>
          ) : (
            <QrCard
              url={displayedQrUrl}
              label={activeQr === 'public' && publicUrl ? 'Public Internet Link' : 'Local Network Link'}
              badge={activeQr === 'public' && publicUrl ? '🌐 Public' : '📡 Local Wi-Fi'}
            />
          )}
        </div>

        {/* ── Right: Links & Info ── */}
        <div className="share-right">

          {/* Public URL */}
          {publicUrl && (
            <div className="url-block public-block">
              <div className="url-block-header">
                <span className="url-type-badge globe">🌐 Public — Works from anywhere</span>
              </div>
              <div className="url-row">
                <code className="url-text">{publicUrl}</code>
                <CopyBtn id="copy-public-btn" text={publicUrl} />
              </div>
              <p className="url-note">Share this with anyone — no Wi-Fi restriction</p>
            </div>
          )}

          {/* Local URL */}
          <div className="url-block local-block">
            <div className="url-block-header">
              <span className="url-type-badge local">📡 Local — Same Wi-Fi only</span>
            </div>
            <div className="url-row">
              <code className="url-text">{localUrl}</code>
              <CopyBtn id="copy-local-btn" text={localUrl} />
            </div>
            <p className="url-note">Works for all devices on the same Wi-Fi network</p>
          </div>

          {/* How-to steps */}
          <div className="share-steps">
            <p className="steps-title">How to access from another device</p>
            <ol className="steps-list">
              {isPublicMode ? (
                <>
                  <li>Scan the <strong>Public QR code</strong> or open the public link on any device's browser.</li>
                  <li>If localtunnel asks for a password, enter your host PC's IP address: <strong>{window.location.hostname}</strong></li>
                  <li>Log in to start using the app.</li>
                </>
              ) : (
                <>
                  <li>Connect the other device to the <strong>same Wi-Fi</strong> network as this PC.</li>
                  <li>Scan the QR code or type the local link in a browser.</li>
                  <li>For remote internet access from other networks, run <code className="inline-code">npm run public</code>.</li>
                </>
              )}
            </ol>
          </div>

          {/* Install as PWA */}
          <div className="install-section">
            <div className="install-info">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <div>
                <p className="install-title">Install as App / ॲप म्हणून स्थापित करा</p>
                <p className="install-desc">Works offline — install to home screen</p>
              </div>
            </div>
            {isInstalled ? (
              <span className="install-badge installed">✓ Installed</span>
            ) : installPrompt ? (
              <button id="install-pwa-btn" className="install-btn" onClick={handleInstall}>
                Install
              </button>
            ) : (
              <span className="install-manual">Browser menu → "Add to Home Screen"</span>
            )}
          </div>
        </div>
      </div>

      {/* ── Offline info footer ── */}
      <div className="offline-info-card">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2" style={{flexShrink: 0}}>
          <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <div>
          <p className="offline-title">Offline Mode / ऑफलाइन मोड</p>
          <p className="offline-desc">
            After the first visit, the app is cached automatically. The interface will load even without internet. Updates will sync when connection is restored.
          </p>
        </div>
      </div>

      {/* ── How to start public mode ── */}
      {!isPublicMode && (
        <div className="public-mode-card">
          <p className="public-mode-title">🚀 Enable Internet Sharing (anyone, anywhere)</p>
          <p className="public-mode-desc">Run this command in the project folder terminal:</p>
          <div className="command-block">
            <code>npm run public</code>
            <CopyBtn id="copy-command-btn" text="npm run public" />
          </div>
        </div>
      )}

    </div>
  );
};

export default SharePage;
