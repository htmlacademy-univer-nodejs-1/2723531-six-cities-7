import { useEffect, useState, useRef, MutableRefObject } from 'react';
import { Map, TileLayer } from 'leaflet';
import type { City } from '../types/types';

const MapSettings = {
  TILE_LAYER: process.env.REACT_APP_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  ATTRIBUTION: process.env.REACT_APP_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};

const useMap = (mapRef: MutableRefObject<HTMLElement | null>, city: City): Map | null => {
  const [map, setMap] = useState<Map | null>(null);
  const initialCity = useRef(city);

  useEffect(() => {
    if (!mapRef.current) { return; }
    const { latitude, longitude } = initialCity.current.location;
    const instance = new Map(mapRef.current, { center: { lat: latitude, lng: longitude } });
    new TileLayer(MapSettings.TILE_LAYER, { attribution: MapSettings.ATTRIBUTION }).addTo(instance);
    setMap(instance);
    return () => { instance.remove(); };
  }, [mapRef]);

  return map;
};

export default useMap;
