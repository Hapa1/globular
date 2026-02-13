import { useRef, useEffect, useCallback, useState } from 'react';
import GlobeGL from 'react-globe.gl';
import type { Pin } from '../types';
import { createPinElement, createPlaceholderElement } from './PinMarker';

interface GlobeClickCoords {
  lat: number;
  lng: number;
}

interface GlobeProps {
  pins: Pin[];
  placeholderCoords: GlobeClickCoords | null;
  onPinClick: (pin: Pin) => void;
  onGlobeClick: (coords: GlobeClickCoords) => void;
}

export default function Globe({ pins, placeholderCoords, onPinClick, onGlobeClick }: GlobeProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeRef = useRef<any>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dimensions, setDimensions] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  useEffect(() => {
    const handleResize = () =>
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const resetIdleTimer = useCallback(() => {
    if (!globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = false;

    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      if (globeRef.current) {
        globeRef.current.controls().autoRotate = true;
      }
    }, 7000);
  }, []);

  useEffect(() => {
    if (!globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.3;

    // Listen to OrbitControls events to detect user interaction
    controls.addEventListener('start', resetIdleTimer);
    return () => {
      controls.removeEventListener('start', resetIdleTimer);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [resetIdleTimer]);

  // Stop rotation when a placeholder is active (user clicked to place a pin)
  useEffect(() => {
    if (!globeRef.current) return;
    if (placeholderCoords) {
      globeRef.current.controls().autoRotate = false;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    }
  }, [placeholderCoords]);

  const handleElement = useCallback(
    (d: object) => createPinElement(d as Pin, onPinClick),
    [onPinClick],
  );

  // Build the html elements data: real pins + optional placeholder
  const htmlData = placeholderCoords
    ? [...pins, { __placeholder: true, lat: placeholderCoords.lat, lng: placeholderCoords.lng }]
    : pins;

  const handleHtmlElement = useCallback(
    (d: object) => {
      if ('__placeholder' in d) {
        return createPlaceholderElement();
      }
      return handleElement(d);
    },
    [handleElement],
  );

  const handleGlobeClick = useCallback(
    (coords: { lat: number; lng: number }) => {
      resetIdleTimer();
      onGlobeClick({ lat: coords.lat, lng: coords.lng });
    },
    [onGlobeClick, resetIdleTimer],
  );

  return (
    <GlobeGL
      ref={globeRef}
      width={dimensions.width}
      height={dimensions.height}
      globeImageUrl="//cdn.jsdelivr.net/npm/three-globe/example/img/earth-night.jpg"
      bumpImageUrl="//cdn.jsdelivr.net/npm/three-globe/example/img/earth-topology.png"
      backgroundImageUrl="//cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png"
      htmlElementsData={htmlData}
      htmlLat="lat"
      htmlLng="lng"
      htmlElement={handleHtmlElement}
      onGlobeClick={handleGlobeClick}
      atmosphereColor="#f43f5e"
      atmosphereAltitude={0.15}
    />
  );
}
