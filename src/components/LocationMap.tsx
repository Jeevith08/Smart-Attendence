import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Circle, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { motion } from 'framer-motion';
import { MapPin, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

// Fix for default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface LocationMapProps {
  centerLat: number;
  centerLng: number;
  radius: number;
  onLocationChange: (lat: number, lng: number, radius: number) => void;
  onSave?: () => void;
  onCancel?: () => void;
}

function MapUpdater({ center, radius }: { center: [number, number]; radius: number }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, 17);
  }, [map, center]);

  return null;
}

function MapEvents({ onClick }: { onClick: (e: L.LeafletMouseEvent) => void }) {
  useMapEvents({
    click: onClick,
  });
  return null;
}

export function LocationMap({ centerLat, centerLng, radius, onLocationChange, onSave, onCancel }: LocationMapProps) {
  const [position, setPosition] = useState<[number, number]>([centerLat, centerLng]);
  const [currentRadius, setCurrentRadius] = useState(radius);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    setPosition([centerLat, centerLng]);
    setCurrentRadius(radius);
  }, [centerLat, centerLng, radius]);

  const handleMapClick = (e: L.LeafletMouseEvent) => {
    const { lat, lng } = e.latlng;
    setPosition([lat, lng]);
    onLocationChange(lat, lng, currentRadius);
  };

  const handleMarkerDrag = () => {
    if (markerRef.current) {
      const { lat, lng } = markerRef.current.getLatLng();
      setPosition([lat, lng]);
      onLocationChange(lat, lng, currentRadius);
    }
  };

  const handleRadiusChange = (value: number[]) => {
    const newRadius = value[0];
    setCurrentRadius(newRadius);
    onLocationChange(position[0], position[1], newRadius);
  };

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-xl p-4">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <Label htmlFor="lat">Latitude</Label>
            <Input
              id="lat"
              type="number"
              step="0.000001"
              value={position[0].toFixed(6)}
              onChange={(e) => {
                const lat = parseFloat(e.target.value);
                if (!isNaN(lat)) {
                  setPosition([lat, position[1]]);
                  onLocationChange(lat, position[1], currentRadius);
                }
              }}
            />
          </div>
          <div>
            <Label htmlFor="lng">Longitude</Label>
            <Input
              id="lng"
              type="number"
              step="0.000001"
              value={position[1].toFixed(6)}
              onChange={(e) => {
                const lng = parseFloat(e.target.value);
                if (!isNaN(lng)) {
                  setPosition([position[0], lng]);
                  onLocationChange(position[0], lng, currentRadius);
                }
              }}
            />
          </div>
        </div>

        <div className="mb-4">
          <Label>Radius: {currentRadius}m</Label>
          <Slider
            value={[currentRadius]}
            onValueChange={handleRadiusChange}
            min={10}
            max={500}
            step={10}
            className="mt-2"
          />
        </div>

        <div className="h-64 rounded-lg overflow-hidden border border-border">
          <MapContainer
            center={position}
            zoom={17}
            style={{ height: '100%', width: '100%' }}
            className="z-0"
            className="z-0"
          >
            <MapEvents onClick={handleMapClick} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapUpdater center={position} radius={currentRadius} />
            <Marker
              position={position}
              draggable
              ref={markerRef}
              eventHandlers={{
                dragend: handleMarkerDrag,
              }}
            />
            <Circle
              center={position}
              radius={currentRadius}
              pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.2 }}
            />
          </MapContainer>
        </div>

        <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          Click on map or drag marker to set location
        </p>
      </div>

      {(onSave || onCancel) && (
        <div className="flex gap-2 justify-end">
          {onCancel && (
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          {onSave && (
            <Button
              onClick={() => {
                // Ensure latest position and radius are passed
                onLocationChange(position[0], position[1], currentRadius);
                // Small delay to ensure state is updated
                setTimeout(() => {
                  onSave?.();
                }, 100);
              }}
              className="min-w-[120px]"
            >
              Save Location
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

