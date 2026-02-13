import { useState, useCallback } from 'react';
import { useAuth } from './context/AuthContext';
import { usePins } from './hooks/usePins';
import Globe from './components/Globe';
import LoginScreen from './components/LoginScreen';
import AddPinSidebar from './components/AddPinSidebar';
import PinListSidebar from './components/PinListSidebar';
import type { Pin } from './types';

export default function App() {
  const { user, isLoading, logout } = useAuth();
  const { pins, addPin, deletePin } = usePins(user?.id);
  const [selectedPin, setSelectedPin] = useState<Pin | null>(null);
  const [addSidebarOpen, setAddSidebarOpen] = useState(false);
  const [placeholderCoords, setPlaceholderCoords] = useState<{ lat: number; lng: number } | null>(null);

  const handleGlobeClick = useCallback(
    (coords: { lat: number; lng: number }) => {
      setPlaceholderCoords(coords);
      if (!addSidebarOpen) {
        setAddSidebarOpen(true);
      }
    },
    [addSidebarOpen],
  );

  const handleAddSidebarOpenChange = useCallback((open: boolean) => {
    setAddSidebarOpen(open);
    if (!open) {
      // Clear placeholder when sidebar closes
      setPlaceholderCoords(null);
    }
  }, []);

  const handleAddPin = useCallback(
    async (pin: Omit<Pin, 'id' | 'created_at'>) => {
      const result = await addPin(pin);
      if (!result.error) {
        // Clear placeholder after successful add
        setPlaceholderCoords(null);
      }
      return result;
    },
    [addPin],
  );

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-bg-dark">
        <p className="text-text-muted animate-pulse">Loading...</p>
      </div>
    );
  }

  if (!user) return <LoginScreen />;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-bg-dark">
      <Globe
        pins={pins}
        placeholderCoords={placeholderCoords}
        onPinClick={setSelectedPin}
        onGlobeClick={handleGlobeClick}
      />

      <AddPinSidebar
        onAddPin={handleAddPin}
        userId={user.id}
        open={addSidebarOpen}
        onOpenChange={handleAddSidebarOpenChange}
        prefillCoords={placeholderCoords}
      />
      <PinListSidebar
        pins={pins}
        onPinClick={setSelectedPin}
        onDeletePin={deletePin}
        currentUserId={user.id}
      />

      {/* Logout button */}
      <button
        onClick={logout}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-20 bg-bg-card/70 backdrop-blur-md border border-text-muted/10 rounded-full px-4 py-1.5 text-text-muted text-xs hover:text-text-primary transition-colors"
      >
        {user.name} &middot; Sign out
      </button>

      {/* Selected pin detail */}
      {selectedPin && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20 bg-bg-card/90 backdrop-blur-md rounded-xl p-4 border border-rose-glow/20 max-w-md w-[90vw]">
          <button
            onClick={() => setSelectedPin(null)}
            className="absolute top-2 right-3 text-text-muted hover:text-text-primary"
          >
            &times;
          </button>
          <h3 className="font-display text-lg">{selectedPin.name}</h3>
          <p className="text-text-muted text-sm mt-1">{selectedPin.description}</p>
          <p className="text-xs text-text-muted mt-2">
            {selectedPin.lat.toFixed(4)}, {selectedPin.lng.toFixed(4)}
          </p>
          {selectedPin.tags.length > 0 && (
            <div className="flex gap-1 mt-2 flex-wrap">
              {selectedPin.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-bg-dark text-text-muted"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
