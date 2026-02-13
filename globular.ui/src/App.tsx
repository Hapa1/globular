import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { usePins } from './hooks/usePins';
import Globe from './components/Globe';
import LoginScreen from './components/LoginScreen';
import AddPinSidebar from './components/AddPinSidebar';
import PinListSidebar from './components/PinListSidebar';
import PinCarousel from './components/PinCarousel';
import PinDetailSidebar from './components/PinDetailSidebar';
import type { Pin } from './types';

// Seattle coordinates (home base)
const SEATTLE_LAT = 47.6062;
const SEATTLE_LNG = -122.3321;

// Calculate distance in miles between two coordinates using Haversine formula
function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959; // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function App() {
  const { user, isLoading, logout } = useAuth();
  const { pins, addPin, deletePin, updatePin, upvotePin } = usePins(user?.id);
  const [selectedPin, setSelectedPin] = useState<Pin | null>(null);
  const [addSidebarOpen, setAddSidebarOpen] = useState(false);
  const [placeholderCoords, setPlaceholderCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [globeReady, setGlobeReady] = useState(false);
  const navigateToRef = useRef<((lat: number, lng: number) => void) | null>(null);

  // Add extra delay for globe to render after auth loads
  useEffect(() => {
    if (!isLoading && user) {
      const timer = setTimeout(() => setGlobeReady(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [isLoading, user]);

  // Calculate stats - distance from Seattle to each visited location
  const stats = useMemo(() => {
    const pastPins = pins.filter(p => p.type === 'past');
    const upcomingPins = pins.filter(p => p.type === 'upcoming');
    
    // Sum distance from Seattle to each visited location
    let totalMiles = 0;
    for (const pin of pastPins) {
      totalMiles += haversineDistance(SEATTLE_LAT, SEATTLE_LNG, pin.lat, pin.lng);
    }

    return {
      citiesVisited: pastPins.length,
      upcomingTrips: upcomingPins.length,
      milesTraveled: Math.round(totalMiles),
    };
  }, [pins]);

  const handleGlobeClick = useCallback(
    (coords: { lat: number; lng: number }) => {
      // Don't allow adding pins while viewing a pin
      if (selectedPin) return;
      
      setPlaceholderCoords(coords);
      if (!addSidebarOpen) {
        setAddSidebarOpen(true);
      }
    },
    [addSidebarOpen, selectedPin],
  );

  const handlePinSelect = useCallback((pin: Pin | null) => {
    setSelectedPin(pin);
    if (pin) {
      // Close add sidebar and clear placeholder when viewing a pin
      setAddSidebarOpen(false);
      setPlaceholderCoords(null);
    }
  }, []);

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

  const handleNavigateToPin = useCallback((pin: Pin) => {
    if (navigateToRef.current) {
      navigateToRef.current(pin.lat, pin.lng);
    }
  }, []);

  if (isLoading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-bg-dark">
        {/* Subtle glow background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#1f6feb]/10 rounded-full blur-[100px]" />
        </div>
        <div className="relative">
          <span className="text-6xl animate-pulse">🌍</span>
          <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[#1f6feb] rounded-full opacity-60" />
          </div>
        </div>
        <p className="text-text-muted text-sm mt-4 animate-pulse">Loading your adventures...</p>
      </div>
    );
  }

  if (!user) return <LoginScreen />;

  // Show loading while globe renders
  if (!globeReady) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-bg-dark">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#1f6feb]/10 rounded-full blur-[100px]" />
        </div>
        <div className="relative">
          <span className="text-6xl animate-pulse">🌍</span>
          <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[#1f6feb] rounded-full opacity-60" />
          </div>
        </div>
        <p className="text-text-muted text-sm mt-4 animate-pulse">Preparing your passport...</p>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-bg-dark">
      <Globe
        pins={pins}
        placeholderCoords={selectedPin ? null : placeholderCoords}
        onPinClick={handlePinSelect}
        onGlobeClick={handleGlobeClick}
        navigateToRef={navigateToRef}
        selectedPin={selectedPin}
        onCloseSelectedPin={() => setSelectedPin(null)}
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
        onPinClick={handlePinSelect}
        onDeletePin={deletePin}
        onUpvotePin={upvotePin}
        currentUserId={user.id}
      />

      {/* Header */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 w-[calc(100%-2rem)] sm:w-auto max-w-lg">
        <div className="bg-bg-card/60 backdrop-blur-xl border border-text-muted/10 rounded-2xl px-4 py-2 sm:px-6 sm:py-3 shadow-lg shadow-black/20 w-full">
          <h1 className="font-display text-base sm:text-xl text-text-primary text-center">
            The Passport ✈️
          </h1>
          <div className="flex items-center justify-center gap-2 sm:gap-4 mt-1 sm:mt-2 text-[10px] sm:text-xs text-text-muted">
            <span>🌍 {stats.citiesVisited} Visited</span>
            <span className="text-text-muted/30">•</span>
            <span>✈️ {stats.upcomingTrips} Upcoming</span>
            <span className="text-text-muted/30">•</span>
            <span>📍 {stats.milesTraveled.toLocaleString()} mi</span>
          </div>
        </div>
        <button
          onClick={logout}
          className="text-text-muted/60 text-[10px] sm:text-xs hover:text-text-primary transition-colors"
        >
          {user.name} · Sign out
        </button>
      </div>

      {/* Pin detail sidebar */}
      <PinDetailSidebar
        pin={selectedPin}
        onClose={() => setSelectedPin(null)}
        onDelete={deletePin}
        onUpdate={updatePin}
        canEdit={selectedPin?.user_id === user.id}
        userId={user.id}
      />

      {/* Pin image carousel */}
      <PinCarousel
        pins={pins}
        onPinSelect={handlePinSelect}
        onNavigateToPin={handleNavigateToPin}
      />
    </div>
  );
}
