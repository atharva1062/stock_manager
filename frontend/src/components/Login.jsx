import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Package, Lock, User, AlertCircle } from 'lucide-react';
import '../styles/login.css';

const Login = () => {
  const { login, register, error: apiError, API_BASE, updateApiBase } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');
  const [showConfig, setShowConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState(API_BASE || '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!username || !password) return;

    if (isRegistering) {
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setLocalError('Password must be at least 6 characters long.');
        return;
      }
    }

    setIsSubmitting(true);
    if (isRegistering) {
      await register(username, password);
    } else {
      await login(username, password);
    }
    setIsSubmitting(false);
  };

  const toggleMode = () => {
    setIsRegistering(!isRegistering);
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setLocalError('');
  };

  const handleSaveServerUrl = (e) => {
    e.preventDefault();
    if (serverUrl) {
      updateApiBase(serverUrl);
      setShowConfig(false);
      setLocalError('');
    }
  };

  const displayedError = localError || apiError;
  const isFetchError = displayedError && (
    displayedError.toLowerCase().includes('failed to fetch') ||
    displayedError.toLowerCase().includes('unreachable') ||
    displayedError.toLowerCase().includes('timed out')
  );

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <Package size={36} />
          </div>
          <h1 className="login-title">StockManager</h1>
          <p className="login-subtitle">
            {isRegistering ? 'Create your manager account' : 'Sign in to manage your inventory'}
          </p>
          <div style={{ marginTop: '0.4rem' }}>
            <button
              type="button"
              onClick={() => setShowConfig(!showConfig)}
              style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '0.75rem', cursor: 'pointer', textDecoration: 'underline' }}
            >
              ⚙️ Server URL: {API_BASE} (Change)
            </button>
          </div>
        </div>

        {displayedError && (
          <div className="login-error" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={18} />
              <span>{displayedError}</span>
            </div>
          </div>
        )}

        {(showConfig || isFetchError) && (
          <div style={{ background: 'rgba(30, 41, 59, 0.9)', border: '1px solid #334155', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
            <p style={{ fontSize: '0.8rem', color: '#f8fafc', marginBottom: '0.5rem', fontWeight: '600' }}>
              ⚡ Set Backend Server URL:
            </p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="url"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="https://stock-manager1.onrender.com"
                style={{ flex: 1, padding: '8px 10px', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid #475569', background: '#0f172a', color: '#fff' }}
              />
              <button
                type="button"
                onClick={handleSaveServerUrl}
                style={{ background: '#22c55e', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '4px', fontSize: '0.8rem', cursor: 'pointer', fontWeight: '600' }}
              >
                Save & Connect
              </button>
            </div>
            <p style={{ fontSize: '0.7rem', color: '#cbd5e1', marginTop: '0.4rem' }}>
              Paste your live Render URL (e.g. <code>https://stock-manager1.onrender.com</code>)
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <div style={{ position: 'relative' }}>
              <User size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                id="username"
                type="text"
                className="form-control"
                style={{ paddingLeft: '36px' }}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isRegistering ? "At least 3 characters" : "Enter username"}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                id="password"
                type="password"
                className="form-control"
                style={{ paddingLeft: '36px' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegistering ? "At least 6 characters" : "Enter password"}
                required
              />
            </div>
          </div>

          {isRegistering && (
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="confirmPassword">Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  id="confirmPassword"
                  type="password"
                  className="form-control"
                  style={{ paddingLeft: '36px' }}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  required
                />
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary login-btn" disabled={isSubmitting} style={{ marginBottom: '1rem' }}>
            {isSubmitting 
              ? (isRegistering ? 'Creating Account...' : 'Signing in...') 
              : (isRegistering ? 'Create Account' : 'Sign In')}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1rem' }}>
          <button 
            type="button" 
            onClick={toggleMode} 
            style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.875rem', fontWeight: '500' }}
          >
            {isRegistering 
              ? 'Already have an account? Sign In' 
              : "Don't have an account? Create one"}
          </button>
        </div>

        {!isRegistering && (
          <div className="login-credentials-tip" style={{ marginTop: '1.5rem' }}>
            <p style={{ fontWeight: '600', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>Default Local Credentials:</p>
            <p>Username: <code>admin</code></p>
            <p>Password: <code>admin123</code></p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
