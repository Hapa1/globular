import { useRef, useEffect, useCallback, useState, useMemo } from 'react';
import type { MutableRefObject } from 'react';
import GlobeGL from 'react-globe.gl';
import * as THREE from 'three';
import type { Pin } from '../types';
import { createPinElement, createPlaceholderElement, createClusterElement } from './PinMarker';
import type { PinCluster } from './PinMarker';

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
  const [altitude, setAltitude] = useState(2.5);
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

  // Track zoom level for clustering
  useEffect(() => {
    if (!globeRef.current) return;
    const controls = globeRef.current.controls();
    const onCameraChange = () => {
      if (!globeRef.current) return;
      const { altitude: alt } = globeRef.current.pointOfView();
      const q = Math.round(alt * 4) / 4; // quantize to 0.25 steps to reduce re-renders
      setAltitude((prev) => (prev !== q ? q : prev));
    };
    controls.addEventListener('change', onCameraChange);
    return () => controls.removeEventListener('change', onCameraChange);
  }, [countries]);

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

  // Cluster pins based on proximity at current zoom level
  const clusteredData = useMemo(() => {
    if (altitude < 0.8) return pins; // No clustering when zoomed in close

    const threshold = altitude * 5; // degrees — scales with zoom
    const used = new Set<number>();
    const result: object[] = [];

    for (let i = 0; i < pins.length; i++) {
      if (used.has(i)) continue;

      const group: Pin[] = [pins[i]];
      used.add(i);

      for (let j = i + 1; j < pins.length; j++) {
        if (used.has(j)) continue;
        const dLat = pins[i].lat - pins[j].lat;
        const dLng = pins[i].lng - pins[j].lng;
        const dist = Math.sqrt(dLat * dLat + dLng * dLng);
        if (dist < threshold) {
          group.push(pins[j]);
          used.add(j);
        }
      }

      if (group.length === 1) {
        result.push(group[0]);
      } else {
        const avgLat = group.reduce((s, p) => s + p.lat, 0) / group.length;
        const avgLng = group.reduce((s, p) => s + p.lng, 0) / group.length;
        result.push({
          __cluster: true,
          lat: avgLat,
          lng: avgLng,
          pins: group,
          count: group.length,
        } as PinCluster);
      }
    }

    return result;
  }, [pins, altitude]);

  const handleElement = useCallback(
    (d: object) => createPinElement(d as Pin, (pin) => {
      pinClickedRef.current = true;
      onPinClick(pin);
      // Reset flag after a short delay
      setTimeout(() => { pinClickedRef.current = false; }, 100);
    }),
    [onPinClick],
  );

  // Build the html elements data: clustered pins + optional placeholder
  const htmlData: object[] = [...clusteredData];
  
  if (placeholderCoords) {
    htmlData.push({ __placeholder: true, lat: placeholderCoords.lat, lng: placeholderCoords.lng });
  }

  const handleClusterClick = useCallback(
    (cluster: PinCluster) => {
      if (globeRef.current) {
        pinClickedRef.current = true;
        setTimeout(() => { pinClickedRef.current = false; }, 100);
        resetIdleTimer();
        const currentAlt = globeRef.current.pointOfView().altitude;
        const newAlt = Math.max(currentAlt * 0.35, 0.5);
        globeRef.current.pointOfView(
          { lat: cluster.lat, lng: cluster.lng, altitude: newAlt },
          800,
        );
      }
    },
    [resetIdleTimer],
  );

  const handleHtmlElement = useCallback(
    (d: object) => {
      if ('__placeholder' in d) {
        return createPlaceholderElement();
      }
      if ('__cluster' in d) {
        return createClusterElement(d as PinCluster, handleClusterClick);
      }
      return handleElement(d);
    },
    [handleElement, handleClusterClick],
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
