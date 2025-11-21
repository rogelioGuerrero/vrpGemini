import { Coordinate, VRPNode } from '../types';

const ORS_BASE_URL = 'https://api.openrouteservice.org/v2';

export interface ORSMatrixResponse {
  durations: number[][]; // seconds
  distances: number[][]; // meters
}

// Helper to transform [lat, lng] to [lon, lat] for ORS
const toOrsCoords = (c: Coordinate) => [c.lng, c.lat];

export const getOrsMatrix = async (nodes: VRPNode[], apiKey: string): Promise<ORSMatrixResponse | null> => {
  if (!apiKey) return null;

  const locations = nodes.map(n => toOrsCoords(n.position));

  try {
    const response = await fetch(`${ORS_BASE_URL}/matrix/driving-car`, {
      method: 'POST',
      headers: {
        'Authorization': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        locations: locations,
        metrics: ['distance', 'duration'],
        units: 'm' // meters
      })
    });

    if (!response.ok) {
      console.warn('ORS Matrix API failed', await response.text());
      return null;
    }

    const data = await response.json();
    return {
      durations: data.durations,
      distances: data.distances
    };
  } catch (error) {
    console.error('Error fetching ORS matrix:', error);
    return null;
  }
};

export const getOrsPolyline = async (stops: Coordinate[], apiKey: string): Promise<{ geometry: [number, number][], distance: number, duration: number } | null> => {
  if (!apiKey || stops.length < 2) return null;

  let totalDistance = 0;
  let totalDuration = 0;
  let allCoordinates: [number, number][] = [];

  // The user specified the GET endpoint which takes start and end coordinates.
  // Since a VRP route has multiple stops, we must fetch the path for each leg (segment)
  // of the journey individually and stitch them together.
  
  // We process segments sequentially to respect rate limits better than parallel requests
  for (let i = 0; i < stops.length - 1; i++) {
    const start = stops[i];
    const end = stops[i+1];
    
    // Endpoint format provided: 
    // https://api.openrouteservice.org/v2/directions/driving-car?api_key=...&start=lon,lat&end=lon,lat
    const url = `${ORS_BASE_URL}/directions/driving-car?api_key=${apiKey}&start=${start.lng},${start.lat}&end=${end.lng},${end.lat}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        console.warn(`ORS Direction Segment ${i} failed:`, response.statusText);
        continue;
      }

      const data = await response.json();
      
      // The GET endpoint returns a FeatureCollection with one feature
      const feature = data.features?.[0];
      
      if (feature) {
         // ORS GeoJSON coordinates are [lon, lat]. Convert to [lat, lon] for Leaflet.
        const segmentCoords = feature.geometry.coordinates.map((c: number[]) => [c[1], c[0]] as [number, number]);
        
        // Add to totals
        totalDistance += feature.properties.summary.distance;
        totalDuration += feature.properties.summary.duration;

        // Stitching: If this is not the first segment, remove the first point of this segment
        // because it overlaps exactly with the last point of the previous segment.
        if (i > 0 && segmentCoords.length > 0) {
          segmentCoords.shift();
        }
        
        allCoordinates = [...allCoordinates, ...segmentCoords];
      }

    } catch (error) {
      console.error(`Error fetching segment ${i}:`, error);
      // Continue to next segment even if one fails, to try to render what we can
    }
  }

  if (allCoordinates.length === 0) return null;

  return {
    geometry: allCoordinates,
    distance: totalDistance, // meters
    duration: totalDuration  // seconds
  };
};