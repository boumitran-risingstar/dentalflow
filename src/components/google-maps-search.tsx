'use client';

import React, { useState, useRef, useEffect } from 'react';
import { APIProvider, Map, useMapsLibrary, useMap } from '@vis.gl/react-google-maps';
import { Input } from '@/components/ui/input';
import { Button } from './ui/button';
import { Loader2, Search } from 'lucide-react';
import { Card, CardContent } from './ui/card';

interface GoogleMapsSearchProps {
  onPlaceSelected: (place: google.maps.places.PlaceResult) => void;
}

export function GoogleMapsSearch({ onPlaceSelected }: GoogleMapsSearchProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="text-destructive-foreground bg-destructive border border-destructive/50 p-4 rounded-md">
        <h3 className="font-semibold">Configuration Error</h3>
        <p className="text-sm">
          Google Maps API Key is missing. Please add
          `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` to your .env file.
        </p>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} libraries={['places']}>
        <div style={{ visibility: 'hidden', height: 0 }}>
            <Map />
        </div>
        <PlacesAutocomplete onPlaceSelected={onPlaceSelected} />
    </APIProvider>
  );
}


function PlacesAutocomplete({ onPlaceSelected }: GoogleMapsSearchProps) {
    const [query, setQuery] = useState('');
    const [predictions, setPredictions] = useState<google.maps.places.AutocompletePrediction[]>([]);
    const [selectedPlace, setSelectedPlace] = useState<google.maps.places.PlaceResult | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    
    const placesLibrary = useMapsLibrary('places');
    const map = useMap();
    const [placesService, setPlacesService] = useState<google.maps.places.PlacesService | null>(null);
    const [autocompleteService, setAutocompleteService] = useState<google.maps.places.AutocompleteService | null>(null);

    useEffect(() => {
        if (placesLibrary && map && !autocompleteService) {
            setAutocompleteService(new placesLibrary.AutocompleteService());
            setPlacesService(new placesLibrary.PlacesService(map));
        }
    }, [placesLibrary, map, autocompleteService]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setQuery(value);
        if (autocompleteService && value) {
            autocompleteService.getPlacePredictions({ input: value }, (newPredictions) => {
                setPredictions(newPredictions || []);
            });
        } else {
            setPredictions([]);
        }
    };

    const handleSelectPrediction = (prediction: google.maps.places.AutocompletePrediction) => {
        setQuery(prediction.description);
        setPredictions([]);
        setIsLoading(true);

        if (placesService && prediction.place_id) {
            const request = {
                placeId: prediction.place_id,
                fields: ['name', 'formatted_address', 'international_phone_number', 'email', 'geometry'],
            };
            placesService.getDetails(request, (place, status) => {
                if (status === google.maps.places.PlacesServiceStatus.OK && place) {
                    setSelectedPlace(place);
                    onPlaceSelected(place);
                    setQuery(''); // Clear input after selection
                }
                setIsLoading(false);
            });
        }
    };
    
    return (
        <div className="relative">
            <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    type="text"
                    value={query}
                    onChange={handleInputChange}
                    placeholder="Search for a business on Google Maps..."
                    className="pl-8"
                    disabled={isLoading || !autocompleteService}
                />
                 {isLoading && <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin" />}
            </div>
            {predictions.length > 0 && (
                 <Card className="absolute z-10 w-full mt-2">
                    <CardContent className="p-2">
                        {predictions.map((prediction) => (
                        <div
                            key={prediction.place_id}
                            className="p-2 hover:bg-accent rounded-md cursor-pointer"
                            onClick={() => handleSelectPrediction(prediction)}
                        >
                            <p className="font-medium text-sm">{prediction.structured_formatting.main_text}</p>
                            <p className="text-xs text-muted-foreground">{prediction.structured_formatting.secondary_text}</p>
                        </div>
                        ))}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
