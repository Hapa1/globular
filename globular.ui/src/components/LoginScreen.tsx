import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen() {
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    const success = await login(name.trim(), secretKey);
    if (!success) {
      setError('Invalid name or secret key');
    }
    setIsSubmitting(false);
  };

  return (
    <div className="flex items-center justify-center h-screen bg-bg-dark">
      <form
        onSubmit={handleSubmit}
        className="bg-bg-card rounded-2xl p-8 shadow-xl border border-rose-glow/20 w-full max-w-sm"
      >
        <h1 className="text-3xl font-display text-center mb-6 bg-gradient-to-r from-rose-glow to-gold-accent bg-clip-text text-transparent">
          Globular
        </h1>
        <p className="text-text-muted text-sm text-center mb-6">
          Our little corner of the world
        </p>

        <label className="block text-text-muted text-sm mb-1">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-bg-dark border border-text-muted/20 rounded-lg px-3 py-2 text-text-primary focus:outline-none focus:ring-2 focus:ring-rose-glow/50 mb-4"
          required
        />

        <label className="block text-text-muted text-sm mb-1">Secret Key</label>
        <input
          type="password"
          value={secretKey}
          onChange={(e) => setSecretKey(e.target.value)}
          className="w-full bg-bg-dark border border-text-muted/20 rounded-lg px-3 py-2 text-text-primary focus:outline-none focus:ring-2 focus:ring-rose-glow/50 mb-6"
          required
        />

        {error && (
          <p className="text-rose-glow text-sm text-center mb-4">{error}</p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2 rounded-lg font-medium bg-gradient-to-r from-rose-glow to-gold-accent text-white hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {isSubmitting ? 'Entering...' : 'Enter'}
        </button>
      </form>
    </div>
  );
}
