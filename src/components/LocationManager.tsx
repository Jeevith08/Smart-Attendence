import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Plus, Trash2, Save, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LocationMap } from '@/components/LocationMap';
import { geocodeAddress, getAllSNSLocations } from '@/lib/geocoding';
import { toast } from 'sonner';
import type { LocationPoint } from '@/lib/location-verification';

interface LocationManagerProps {
  locations: LocationPoint[];
  onLocationsChange: (locations: LocationPoint[]) => void;
  onSave: () => void;
  radius: number;
  onRadiusChange: (radius: number) => void;
}

export function LocationManager({
  locations,
  onLocationsChange,
  onSave,
  radius,
  onRadiusChange
}: LocationManagerProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [newLocation, setNewLocation] = useState<Partial<LocationPoint>>({});
  const [loading, setLoading] = useState(false);

  const handleAddLocation = () => {
    if (!newLocation.lat || !newLocation.lng) {
      toast.error('Please set a location on the map or use geocoding');
      return;
    }
    onLocationsChange([
      ...locations,
      {
        lat: newLocation.lat!,
        lng: newLocation.lng!,
        radius: newLocation.radius || radius, // Use specific radius if set, otherwise global radius
        name: newLocation.name || `Location ${locations.length + 1}`,
        address: newLocation.address,
      },
    ]);
    setNewLocation({});
    toast.success('Location added');
  };

  const handleDeleteLocation = (index: number) => {
    const updated = locations.filter((_, i) => i !== index);
    onLocationsChange(updated);
    toast.success('Location removed');
  };

  const handleLoadAllSNS = async () => {
    setLoading(true);
    toast.loading('Fetching all SNS locations...');

    try {
      const snsLocations = await getAllSNSLocations();

      if (snsLocations.length > 0) {
        const locationPoints: LocationPoint[] = snsLocations.map((loc) => ({
          lat: loc.lat,
          lng: loc.lng,
          radius: radius,
          name: loc.name,
          address: loc.address,
        }));

        onLocationsChange(locationPoints);
        toast.dismiss();
        toast.success(`Loaded ${snsLocations.length} SNS locations successfully!`);
      } else {
        toast.dismiss();
        toast.error('Failed to fetch locations');
      }
    } catch (error) {
      console.error('Error loading SNS locations:', error);
      toast.dismiss();
      toast.error('Failed to load locations');
    } finally {
      setLoading(false);
    }
  };

  const handleGeocodeAddress = async (address: string) => {
    if (!address.trim()) {
      toast.error('Please enter an address');
      return;
    }

    setLoading(true);
    toast.loading('Geocoding address...');

    const result = await geocodeAddress(address);
    toast.dismiss();

    if (result) {
      setNewLocation({
        ...newLocation,
        lat: result.lat,
        lng: result.lng,
        address: result.address,
      });
      toast.success('Address geocoded successfully');
    } else {
      toast.error('Failed to geocode address');
    }

    setLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Load All SNS Locations Button */}
      <div className="flex gap-2 items-center">
        <Button
          onClick={handleLoadAllSNS}
          disabled={loading}
          variant="default"
          className="flex-1"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />Loading...
            </>
          ) : (
            <>
              <MapPin className="w-4 h-4 mr-2" />
              Load All 3 SNS Locations
            </>
          )}
        </Button>
      </div>

      {/* Global Radius Setting */}
      <div className="glass-card rounded-xl p-4">
        <Label>Global Radius (applies to all locations): {radius}m</Label>
        <Slider
          value={[radius]}
          onValueChange={(value) => {
            const newRadius = value[0];
            onRadiusChange(newRadius);
            // Parent component (StaffDashboard) handles updating the locations array
          }}
          min={10}
          max={20000}
          step={10}
          className="mt-2"
        />
      </div>

      {/* Add New Location */}
      <div className="glass-card rounded-xl p-6">
        <h3 className="text-lg font-semibold mb-4">Add New Location</h3>
        <div className="space-y-4">
          <div>
            <Label>Location Name</Label>
            <Input
              placeholder="e.g., SNS Bus Stop"
              value={newLocation.name || ''}
              onChange={(e) => setNewLocation({ ...newLocation, name: e.target.value })}
              className="mt-1"
            />
          </div>

          <div>
            <Label>Address (for geocoding)</Label>
            <div className="flex gap-2 mt-1">
              <Input
                placeholder="Enter address to geocode..."
                value={newLocation.address || ''}
                onChange={(e) => setNewLocation({ ...newLocation, address: e.target.value })}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && newLocation.address) {
                    handleGeocodeAddress(newLocation.address);
                  }
                }}
              />
              <Button
                variant="outline"
                onClick={() => newLocation.address && handleGeocodeAddress(newLocation.address)}
                disabled={loading || !newLocation.address}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Latitude</Label>
              <Input
                type="number"
                step="0.000001"
                placeholder="0.000000"
                value={newLocation.lat || ''}
                onChange={(e) => {
                  const lat = parseFloat(e.target.value);
                  setNewLocation({ ...newLocation, lat: isNaN(lat) ? undefined : lat });
                }}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Longitude</Label>
              <Input
                type="number"
                step="0.000001"
                placeholder="0.000000"
                value={newLocation.lng || ''}
                onChange={(e) => {
                  const lng = parseFloat(e.target.value);
                  setNewLocation({ ...newLocation, lng: isNaN(lng) ? undefined : lng });
                }}
                className="mt-1"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                if (navigator.geolocation) {
                  setLoading(true);
                  navigator.geolocation.getCurrentPosition(
                    (position) => {
                      setNewLocation({
                        ...newLocation,
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                      });
                      setLoading(false);
                      toast.success('Current location fetched');
                    },
                    (error) => {
                      console.error('Geolocation error:', error);
                      let errorMessage = 'Failed to get current location';
                      switch (error.code) {
                        case error.PERMISSION_DENIED:
                          errorMessage = 'Location permission denied. Please enable location services.';
                          break;
                        case error.POSITION_UNAVAILABLE:
                          errorMessage = 'Location information is unavailable.';
                          break;
                        case error.TIMEOUT:
                          errorMessage = 'The request to get user location timed out.';
                          break;
                      }
                      toast.error(errorMessage);
                      setLoading(false);
                    },
                    {
                      enableHighAccuracy: true,
                      timeout: 10000,
                      maximumAge: 0
                    }
                  );
                } else {
                  toast.error('Geolocation is not supported by this browser.');
                }
              }}
            >
              <MapPin className="w-4 h-4 mr-2" /> Use Current Location
            </Button>
          </div>

          {newLocation.lat && newLocation.lng && (
            <div className="h-64 rounded-lg overflow-hidden border border-border">
              <LocationMap
                centerLat={newLocation.lat}
                centerLng={newLocation.lng}
                radius={newLocation.radius || radius}
                onLocationChange={(lat, lng, rad) => {
                  setNewLocation({ ...newLocation, lat, lng, radius: rad });
                }}
              />
            </div>
          )}

          <Button
            onClick={handleAddLocation}
            className="w-full"
            disabled={!newLocation.lat || !newLocation.lng}
          >
            <Plus className="w-4 h-4 mr-2" />Add Location
          </Button>
        </div>
      </div>

      {/* Existing Locations List */}
      <div className="glass-card rounded-xl p-6">
        <h3 className="text-lg font-semibold mb-4">
          Configured Locations ({locations.length})
        </h3>
        {locations.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MapPin className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No locations configured. Add locations above or load all SNS locations.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Coordinates</TableHead>
                  <TableHead>Radius</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {locations.map((location, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">
                      {location.name || `Location ${index + 1}`}
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                    </TableCell>
                    <TableCell>{location.radius}m</TableCell>
                    <TableCell>
                      <CheckCircle2 className="w-4 h-4 text-success" />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteLocation(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Save Button */}
      {locations.length > 0 && (
        <div className="flex justify-end">
          <Button onClick={onSave} size="lg" className="min-w-[200px]">
            <Save className="w-4 h-4 mr-2" />
            Save All Locations
          </Button>
        </div>
      )}
    </div>
  );
}

