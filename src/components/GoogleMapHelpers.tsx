import React, { useEffect, useRef } from 'react';
import { useMap } from '@vis.gl/react-google-maps';

interface MapCircleProps {
  center: { lat: number; lng: number };
  radius: number;
  strokeColor: string;
  strokeOpacity?: number;
  strokeWeight?: number;
  fillColor: string;
  fillOpacity?: number;
  onClick?: () => void;
}

/** Imperative google.maps.Circle stored in useRef to prevent render loops. */
export const MapCircle: React.FC<MapCircleProps> = ({
  center,
  radius,
  strokeColor,
  strokeOpacity = 0.75,
  strokeWeight = 1.5,
  fillColor,
  fillOpacity = 0.16,
  onClick,
}) => {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);
  const onClickRef = useRef(onClick);

  useEffect(() => {
    onClickRef.current = onClick;
  });

  useEffect(() => {
    if (!map) return;
    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center,
        radius,
        strokeColor,
        strokeOpacity,
        strokeWeight,
        fillColor,
        fillOpacity,
        clickable: Boolean(onClickRef.current),
      });
      circleRef.current.addListener('click', () => {
        onClickRef.current?.();
      });
    } else {
      circleRef.current.setOptions({
        map,
        center,
        radius,
        strokeColor,
        strokeOpacity,
        strokeWeight,
        fillColor,
        fillOpacity,
        clickable: Boolean(onClickRef.current),
      });
    }
  }, [map, center.lat, center.lng, radius, strokeColor, strokeOpacity, strokeWeight, fillColor, fillOpacity]);

  useEffect(() => {
    return () => {
      circleRef.current?.setMap(null);
      circleRef.current = null;
    };
  }, []);

  return null;
};

interface MapPolylineProps {
  path: Array<{ lat: number; lng: number }>;
  strokeColor: string;
  strokeOpacity?: number;
  strokeWeight?: number;
  dashed?: boolean;
}

/** Imperative google.maps.Polyline stored in useRef. */
export const MapPolyline: React.FC<MapPolylineProps> = ({
  path,
  strokeColor,
  strokeOpacity = 0.9,
  strokeWeight = 4,
  dashed = false,
}) => {
  const map = useMap();
  const polyRef = useRef<google.maps.Polyline | null>(null);

  const pathKey = path.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|');

  useEffect(() => {
    if (!map || path.length === 0) return;
    const options: google.maps.PolylineOptions = {
      map,
      path,
      strokeColor,
      strokeOpacity: dashed ? 0 : strokeOpacity,
      strokeWeight,
      icons: dashed
        ? [
            {
              icon: { path: 'M 0,-1 0,1', strokeOpacity: strokeOpacity, scale: 3 },
              offset: '0',
              repeat: '16px',
            },
          ]
        : undefined,
    };

    if (!polyRef.current) {
      polyRef.current = new google.maps.Polyline(options);
    } else {
      polyRef.current.setOptions(options);
    }
  }, [map, pathKey, strokeColor, strokeOpacity, strokeWeight, dashed]);

  useEffect(() => {
    return () => {
      polyRef.current?.setMap(null);
      polyRef.current = null;
    };
  }, []);

  return null;
};

interface MapCameraSyncProps {
  centerLat: number;
  centerLng: number;
  zoom?: number;
}

/** Gently pans the Google Map when user-selected coordinates change. */
export const MapCameraSync: React.FC<MapCameraSyncProps> = ({ centerLat, centerLng, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: centerLat, lng: centerLng });
    if (typeof zoom === 'number') {
      map.setZoom(zoom);
    }
  }, [map, centerLat, centerLng, zoom]);
  return null;
};

interface FitBoundsHelperProps {
  pointsKey: string;
  points: Array<{ lat: number; lng: number }>;
  padding?: number;
}

export const FitBoundsHelper: React.FC<FitBoundsHelperProps> = ({
  pointsKey,
  points,
  padding = 55,
}) => {
  const map = useMap();
  useEffect(() => {
    if (!map || points.length === 0) return;
    if (points.length === 1) {
      map.panTo(points[0]);
      map.setZoom(13);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    for (const pt of points) bounds.extend(pt);
    map.fitBounds(bounds, padding);
  }, [map, pointsKey, padding]);
  return null;
};
