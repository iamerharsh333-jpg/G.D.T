export type ActiveView =
  | 'overview'
  | '3d-city'
  | 'buildings'
  | 'roads'
  | 'infrastructure'
  | 'population'
  | 'environment'
  | 'traffic'
  | 'urban-planning'
  | 'reports'
  | 'settings';

export type BuildingType =
  | 'Commercial Office'
  | 'Residential High-rise'
  | 'Mixed Use'
  | 'IT Tech Park'
  | 'Shopping Mall'
  | 'Industrial / Logistics'
  | 'Civic / Government'
  | string;

export type LandUseCategory =
  | 'Commercial'
  | 'Residential'
  | 'Mixed Use'
  | 'Institutional'
  | 'Industrial'
  | 'Recreational / Open Space'
  | string;

export type HeightSource = 'measured' | 'source-provided' | 'levels-derived' | 'estimated';

export interface BuildingData {
  id: string;
  osm_id?: string;
  name: string;
  hasSourceName?: boolean;
  type: BuildingType;
  building_type?: string;
  height: number; // meters
  height_source: HeightSource;
  hasSourceHeight?: boolean;
  floors?: number | null;
  hasSourceLevels?: boolean;
  landUse: LandUseCategory;
  coordinates: {
    lat: number;
    lng: number;
  };
  footprintAreaSqm?: number;
  sector?: string;
  status: 'REAL OSM DATA' | 'DEMO DATA';
  energyRating?: string;
  builtYear?: number;
  occupancyEstimate?: number;
  rawTags?: Record<string, any>;
  dataSource: string;
}

export type RoadCategory =
  | 'Motorway / Expressway'
  | 'Primary / Secondary Arterial'
  | 'Tertiary / Sector Road'
  | 'Residential Street'
  | 'Service / Pedestrian Path'
  | 'Expressway'
  | 'Arterial Road'
  | 'Sector Road'
  | 'Internal Street';

export interface RoadData {
  id: string;
  osm_id?: string;
  name: string;
  hasSourceName?: boolean;
  category: RoadCategory;
  highwayType?: string;
  lanes: number;
  hasSourceLanes?: boolean;
  lengthKm: number;
  speedLimitKmph: number;
  hasSourceSpeed?: boolean;
  surfaceType: string;
  oneway?: string | null;
  hasSourceOneway?: boolean;
  coordinates: [number, number][]; // [lon, lat] pairs
  congestionLevel: 'Low' | 'Moderate' | 'Heavy' | 'Critical';
  visualPriority?: number;
  color?: string;
  dataSource?: string;
  rawTags?: Record<string, any>;
}

export type InfrastructureCategory =
  | 'Healthcare Facility'
  | 'Educational Institution'
  | 'Public Transport'
  | 'Parks & Greenery'
  | 'Water Body & Drainage'
  | 'Land Use & Zoning'
  | 'Hospital'
  | 'School / University'
  | 'Park / Green Space'
  | 'Power & Utilities'
  | 'Rapid Transit / Metro'
  | 'Civic Facility'
  | 'Water Body'
  | 'Public Amenity';

export interface InfrastructurePoint {
  id: string;
  osm_id?: string;
  name: string;
  hasSourceName?: boolean;
  category: InfrastructureCategory;
  subType?: string;
  geometryType?: string;
  lat: number;
  lng: number;
  sector?: string;
  capacity?: string;
  operationalStatus: 'Operational' | 'Under Maintenance' | 'Planned' | 'Active';
  description: string;
  operator?: string;
  network?: string;
  dataSource?: string;
  rawTags?: Record<string, any>;
}

export type TimeOfDay = 'day' | 'noon' | 'dusk' | 'night';

export type CameraPresetKey =
  | 'cybercity'
  | 'golfcourse'
  | 'nh48'
  | 'overview'
  | 'udyogvihar'
  | 'street-cybercity'
  | 'street-nh48'
  | 'building-hero';

export interface MapLayerConfig {
  buildings: boolean;
  roads: boolean;
  motorways: boolean;
  arterials: boolean;
  residentialRoads: boolean;
  serviceRoads: boolean;
  landuse: boolean;
  parks: boolean;
  healthcare: boolean;
  education: boolean;
  transport: boolean;
  water: boolean;
  amenities: boolean;
  boundaries: boolean;
  greenCover: boolean;
  nightLighting: boolean;
  timeOfDay?: TimeOfDay;
  basemapStyle: 'dark' | 'satellite' | 'osm';
}

export interface MapCameraState {
  longitude: number;
  latitude: number;
  height: number;
  heading: number;
  pitch: number;
  roll: number;
}

export interface LayerMetadata {
  count: number;
  file: string;
  size_kb: number;
}

export interface DatasetMetadata {
  region: string;
  focus_area: string;
  bbox: number[];
  source: string;
  processed_at: string;
  layers: Record<string, LayerMetadata>;
}

// Type Guards for Runtime Geospatial Model Validation
export function isBuildingData(obj: any): obj is BuildingData {
  return obj && typeof obj.height === 'number' && obj.coordinates && typeof obj.coordinates.lat === 'number';
}

export function isRoadData(obj: any): obj is RoadData {
  return obj && typeof obj.lanes === 'number' && typeof obj.lengthKm === 'number' && Array.isArray(obj.coordinates);
}

export function isInfrastructurePoint(obj: any): obj is InfrastructurePoint {
  return obj && typeof obj.category === 'string' && typeof obj.lat === 'number' && typeof obj.lng === 'number';
}

// Gurugram Urban Center & GMDA Bounding Constants
export const GURUGRAM_COORDINATES = {
  CYBER_CITY: { lng: 77.0890, lat: 28.4940, height: 1200.0 },
  UDYOG_VIHAR: { lng: 77.0780, lat: 28.5020, height: 1400.0 },
  NH48_CORRIDOR: { lng: 77.0850, lat: 28.4980, height: 1800.0 },
  GOLF_COURSE_ROAD: { lng: 77.1000, lat: 28.4550, height: 2500.0 },
  REGION_OVERVIEW: { lng: 77.0850, lat: 28.4800, height: 9500.0 },
} as const;

export const GMDA_BOUNDARY_COORDINATES = [
  76.9200, 28.3400,
  76.9000, 28.4200,
  76.9800, 28.5200,
  77.1250, 28.5150,
  77.1450, 28.4450,
  77.1150, 28.3600,
  77.0100, 28.3300,
] as const;
