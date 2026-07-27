import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Package, Lock, User, AlertCircle } from 'lucide-react';
import '../styles/login.css';

const Login = () => {
  const { login, register, error: apiError } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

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

  const displayedError = localError || apiError;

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
        </div>

        {displayedError && (
          <div className="login-error">
            <AlertCircle size={18} />
            <span>{displayedError}</span>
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
