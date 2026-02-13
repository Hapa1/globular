import { useRef, useEffect, useCallback, useState } from 'react';
import type { MutableRefObject } from 'react';
import GlobeGL from 'react-globe.gl';
import * as THREE from 'three';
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
  navigateToRef?: MutableRefObject<((lat: number, lng: number) => void) | null>;
  selectedPin: Pin | null;
  onCloseSelectedPin?: () => void;
}

const GEOJSON_URL =
  'https://cdn.jsdelivr.net/npm/three-globe@2/example/hexed-polygons/ne_110m_admin_0_countries.geojson';

export default function Globe({ pins, placeholderCoords, onPinClick, onGlobeClick, navigateToRef, selectedPin, onCloseSelectedPin }: GlobeProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeRef = useRef<any>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinClickedRef = useRef(false);
  const [countries, setCountries] = useState<object[]>([]);
  const [dimensions, setDimensions] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  // Fetch land polygons for dot grid
  useEffect(() => {
    fetch(GEOJSON_URL)
      .then((r) => r.json())
      .then((data) => setCountries(data.features));
  }, []);

  useEffect(() => {
    const handleResize = () =>
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Set dark background via Three.js scene + renderer
  useEffect(() => {
    if (!globeRef.current) return;
    const scene = globeRef.current.scene();
    const renderer = globeRef.current.renderer();
    const bgColor = new THREE.Color('#040d21');
    scene.background = bgColor;
    renderer.setClearColor(bgColor, 1);
  }, [countries]); // re-run once globe is ready with data

  const resetIdleTimer = useCallback(() => {
    if (!globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = false;

    // Close selected pin popup on interaction
    if (onCloseSelectedPin) {
      onCloseSelectedPin();
    }

    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      if (globeRef.current) {
        globeRef.current.controls().autoRotate = true;
      }
    }, 7000);
  }, [onCloseSelectedPin]);

  useEffect(() => {
    if (!globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.3;
    
    // Enable touch controls
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;
    controls.rotateSpeed = 0.5;
    controls.enablePan = false;

    // Listen to OrbitControls events to detect user interaction
    controls.addEventListener('start', resetIdleTimer);
    return () => {
      controls.removeEventListener('start', resetIdleTimer);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [resetIdleTimer]);

  // Expose navigation function via ref
  useEffect(() => {
    if (navigateToRef) {
      navigateToRef.current = (lat: number, lng: number) => {
        if (globeRef.current) {
          resetIdleTimer();
          globeRef.current.pointOfView({ lat, lng, altitude: 1.5 }, 1000);
        }
      };
    }
  }, [navigateToRef, resetIdleTimer]);

  // Stop rotation when a placeholder is active (user clicked to place a pin)
  useEffect(() => {
    if (!globeRef.current) return;
    if (placeholderCoords) {
      globeRef.current.controls().autoRotate = false;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    }
  }, [placeholderCoords]);

  // Stop globe entirely when a pin is selected
  useEffect(() => {
    if (!globeRef.current) return;
    if (selectedPin) {
      globeRef.current.controls().autoRotate = false;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    }
  }, [selectedPin]);

  const handleElement = useCallback(
    (d: object) => createPinElement(d as Pin, (pin) => {
      pinClickedRef.current = true;
      onPinClick(pin);
      // Reset flag after a short delay
      setTimeout(() => { pinClickedRef.current = false; }, 100);
    }),
    [onPinClick],
  );

  // Build the html elements data: real pins + optional placeholder
  const htmlData: object[] = [...pins];
  
  if (placeholderCoords) {
    htmlData.push({ __placeholder: true, lat: placeholderCoords.lat, lng: placeholderCoords.lng });
  }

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
      // Skip if a pin was just clicked
      if (pinClickedRef.current) {
        return;
      }
      resetIdleTimer();
      onGlobeClick({ lat: coords.lat, lng: coords.lng });
    },
    [onGlobeClick, resetIdleTimer],
  );

  // Custom globe material for blue-tinted sphere
  const globeMaterial = new THREE.MeshPhongMaterial({
    color: new THREE.Color('#1a2744'),
    emissive: new THREE.Color('#0a1628'),
    shininess: 20,
    transparent: true,
    opacity: 0.95,
  });

  return (
    <GlobeGL
      ref={globeRef}
      width={dimensions.width}
      height={dimensions.height}
      backgroundColor="rgba(0,0,0,0)"
      showGlobe={true}
      globeMaterial={globeMaterial}
      showAtmosphere={true}
      atmosphereColor="#3b82f6"
      atmosphereAltitude={0.2}
      // Dot grid for land masses
      hexPolygonsData={countries}
      hexPolygonGeoJsonGeometry="geometry"
      hexPolygonColor={() => 'rgb(27, 162, 216)'}
      hexPolygonAltitude={0.005}
      hexPolygonResolution={4}
      hexPolygonMargin={0.75}
      hexPolygonUseDots={true}
      hexPolygonDotResolution={8}
      // Pin markers
      htmlElementsData={htmlData}
      htmlLat="lat"
      htmlLng="lng"
      htmlElement={handleHtmlElement}
      onGlobeClick={handleGlobeClick}
    />
  );
}
