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
    <div className="flex items-center justify-center min-h-[100dvh] bg-bg-dark px-5 py-8">
      {/* Subtle glow background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[600px] sm:h-[600px] bg-[#1f6feb]/10 rounded-full blur-[80px] sm:blur-[100px]" />
      </div>
      
      <form
        onSubmit={handleSubmit}
        className="relative bg-bg-sidebar/80 backdrop-blur-md rounded-2xl p-6 sm:p-8 shadow-2xl shadow-black/50 border border-text-muted/10 w-full max-w-sm"
      >
        <div className="flex items-center justify-center gap-3 mb-2">
          <span className="text-3xl sm:text-4xl">🌍</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-display text-center mb-2 text-text-primary">
          Globular
        </h1>
        <p className="text-text-muted text-xs sm:text-sm text-center mb-6 sm:mb-8">
          Our little corner of the world
        </p>

        <label className="block text-text-muted text-xs mb-1.5">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-bg-dark border border-text-muted/20 rounded-lg px-3 py-2.5 text-text-primary text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1f6feb]/50 focus:border-[#1f6feb]/50 mb-4 transition-all"
          placeholder="Enter your name"
          required
          autoComplete="name"
        />

        <label className="block text-text-muted text-xs mb-1.5">Secret Key</label>
        <input
          type="password"
          value={secretKey}
          onChange={(e) => setSecretKey(e.target.value)}
          className="w-full bg-bg-dark border border-text-muted/20 rounded-lg px-3 py-2.5 text-text-primary text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1f6feb]/50 focus:border-[#1f6feb]/50 mb-6 transition-all"
          placeholder="Enter your secret key"
          required
          autoComplete="current-password"
        />

        {error && (
          <p className="text-rose-glow text-sm text-center mb-4">{error}</p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 sm:py-2.5 rounded-lg font-medium text-sm bg-[#238636] hover:bg-[#2ea043] active:bg-[#2ea043] text-white transition-colors disabled:opacity-50"
        >
          {isSubmitting ? 'Entering...' : 'Enter'}
        </button>
      </form>
    </div>
  );
}
