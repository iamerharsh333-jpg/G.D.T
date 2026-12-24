/**
 * Lazy-loaded DuckDB-WASM Spatial Analytics Service for Gurugram Digital Twin.
 *
 * Architecture adapted from opengeos/GeoLibre (MIT License):
 * - Uses @duckdb/duckdb-wasm + the DuckDB `spatial` extension in a Web Worker.
 * - Loads real OSM GeoJSON layers from /data/*.geojson on demand (zero startup overhead).
 * - Transforms WGS84 (EPSG:4326) geometries to UTM Zone 43N (EPSG:32643) for
 *   accurate meter, kilometer, and hectare calculations in Gurugram.
 */

export interface ZoneBuildingCountRow {
  zoneName: string;
  zoneType: string;
  buildingCount: number;
  totalFootprintSqm: number;
  avgHeightM: number;
}

export interface BboxSummary {
  buildingCount: number;
  roadCount: number;
  healthcareCount: number;
  educationCount: number;
  totalFootprintSqm: number;
}

export interface FacilityProximityRow {
  facilityName: string;
  facilityType: string;
  buildingsWithinRadius: number;
  nearestBuildingM: number | null;
}

export interface RoadLengthRow {
  category: string;
  segmentCount: number;
  totalLengthKm: number;
  avgLanes: number;
}

export interface LandUseStatRow {
  landuseType: string;
  zoneCount: number;
  totalAreaHa: number;
  intersectingBuildings: number;
}

export interface WaterBufferIntersectionRow {
  layer: 'building' | 'road';
  featureId: string;
  featureName: string;
  featureType: string;
  waterName: string;
  distanceM: number;
}

export interface SpatialEngineStatus {
  initialized: boolean;
  spatialLoaded: boolean;
  loadedLayers: string[];
  initTimeMs: number | null;
  bundleType: string | null;
}

type LayerName =
  | 'buildings'
  | 'roads'
  | 'healthcare'
  | 'education'
  | 'landuse'
  | 'parks'
  | 'water';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let dbPromise: Promise<{ db: any; conn: any; bundleType: string; initTimeMs: number }> | null = null;
const loadedLayers = new Set<LayerName>();
let spatialExtensionLoaded = false;

function toNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (typeof val === 'bigint') return Number(val);
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowsFromArrow(table: any): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = [];
  const raw = table.toArray();
  for (const row of raw) {
    rows.push(typeof row.toJSON === 'function' ? row.toJSON() : { ...row });
  }
  return rows;
}

async function getEngine() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const start = performance.now();
      const [duckdb, ehWasm, ehWorker, mvpWasm, mvpWorker] = await Promise.all([
        import('@duckdb/duckdb-wasm'),
        import('@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url'),
        import('@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url'),
        import('@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url'),
        import('@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url'),
      ]);

      const bundles = {
        mvp: {
          mainModule: mvpWasm.default,
          mainWorker: mvpWorker.default,
        },
        eh: {
          mainModule: ehWasm.default,
          mainWorker: ehWorker.default,
        },
      };

      const bundle = await duckdb.selectBundle(bundles);
      const worker = new Worker(bundle.mainWorker!);
      const logger = new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING);
      const db = new duckdb.AsyncDuckDB(logger, worker);
      await db.instantiate(bundle.mainModule, bundle.pthreadWorker);

      const conn = await db.connect();
      await conn.query('INSTALL spatial; LOAD spatial;');
      spatialExtensionLoaded = true;

      const initTimeMs = Math.round(performance.now() - start);
      const bundleType = bundle.mainModule.includes('eh') ? 'eh' : 'mvp';
      return { db, conn, bundleType, initTimeMs };
    })().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

async function ensureLayers(layers: LayerName[]) {
  const { db, conn } = await getEngine();
  for (const layer of layers) {
    if (loadedLayers.has(layer)) continue;
    const res = await fetch(`/data/${layer}.geojson`);
    if (!res.ok) {
      throw new Error(`Failed to fetch /data/${layer}.geojson (${res.status})`);
    }
    const buf = new Uint8Array(await res.arrayBuffer());
    const vfsName = `${layer}.geojson`;
    await db.registerFileBuffer(vfsName, buf);
    await conn.query(`
      CREATE OR REPLACE TABLE ${layer} AS
      SELECT *, ST_Transform(geom, 'EPSG:4326', 'EPSG:32643', true) AS geom_utm
      FROM ST_Read('${vfsName}');
    `);
    loadedLayers.add(layer);
  }
  return conn;
}

export const spatialAnalyticsService = {
  async initialize(): Promise<SpatialEngineStatus> {
    const engine = await getEngine();
    return {
      initialized: true,
      spatialLoaded: spatialExtensionLoaded,
      loadedLayers: Array.from(loadedLayers),
      initTimeMs: engine.initTimeMs,
      bundleType: engine.bundleType,
    };
  },

  getStatus(): SpatialEngineStatus {
    return {
      initialized: Boolean(dbPromise && spatialExtensionLoaded),
      spatialLoaded: spatialExtensionLoaded,
      loadedLayers: Array.from(loadedLayers),
      initTimeMs: null,
      bundleType: null,
    };
  },

  /**
   * Count buildings intersecting each landuse or park polygon.
   */
  async countBuildingsInZones(zoneLayer: 'landuse' | 'parks' = 'landuse'): Promise<ZoneBuildingCountRow[]> {
    const conn = await ensureLayers(['buildings', zoneLayer]);
    const zoneTypeExpr = zoneLayer === 'landuse' ? "COALESCE(NULLIF(z.landuse, ''), z.category, 'zone')" : "COALESCE(NULLIF(z.type, ''), z.category, 'park')";
    const result = await conn.query(`
      SELECT
        COALESCE(NULLIF(z.name, ''), CAST(z.id AS VARCHAR), 'Unnamed Zone') AS zone_name,
        ${zoneTypeExpr} AS zone_type,
        COUNT(b.id) AS building_count,
        COALESCE(SUM(COALESCE(b.footprint_area_sqm, ST_Area(b.geom_utm))), 0) AS total_footprint_sqm,
        COALESCE(AVG(b.height), 0) AS avg_height_m
      FROM ${zoneLayer} z
      LEFT JOIN buildings b
        ON ST_Intersects(z.geom_utm, b.geom_utm)
      WHERE ST_GeometryType(z.geom) IN ('POLYGON', 'MULTIPOLYGON')
      GROUP BY 1, 2
      HAVING COUNT(b.id) > 0
      ORDER BY building_count DESC, total_footprint_sqm DESC
      LIMIT 25;
    `);
    return rowsFromArrow(result).map((r) => ({
      zoneName: String(r.zone_name ?? 'Unnamed Zone'),
      zoneType: String(r.zone_type ?? zoneLayer),
      buildingCount: toNumber(r.building_count),
      totalFootprintSqm: Math.round(toNumber(r.total_footprint_sqm)),
      avgHeightM: Math.round(toNumber(r.avg_height_m) * 10) / 10,
    }));
  },

  /**
   * Count features within a geographic bounding box (EPSG:4326).
   */
  async queryBoundingBox(
    minLng: number,
    minLat: number,
    maxLng: number,
    maxLat: number
  ): Promise<BboxSummary> {
    const conn = await ensureLayers(['buildings', 'roads', 'healthcare', 'education']);
    const env = `ST_Transform(ST_MakeEnvelope(${minLng}, ${minLat}, ${maxLng}, ${maxLat}), 'EPSG:4326', 'EPSG:32643', true)`;
    const result = await conn.query(`
      SELECT
        (SELECT COUNT(*) FROM buildings WHERE ST_Intersects(geom_utm, ${env})) AS building_count,
        (SELECT COUNT(*) FROM roads WHERE ST_Intersects(geom_utm, ${env})) AS road_count,
        (SELECT COUNT(*) FROM healthcare WHERE ST_Intersects(geom_utm, ${env})) AS healthcare_count,
        (SELECT COUNT(*) FROM education WHERE ST_Intersects(geom_utm, ${env})) AS education_count,
        (SELECT COALESCE(SUM(COALESCE(footprint_area_sqm, ST_Area(geom_utm))), 0) FROM buildings WHERE ST_Intersects(geom_utm, ${env})) AS total_footprint_sqm;
    `);
    const row = rowsFromArrow(result)[0] ?? {};
    return {
      buildingCount: toNumber(row.building_count),
      roadCount: toNumber(row.road_count),
      healthcareCount: toNumber(row.healthcare_count),
      educationCount: toNumber(row.education_count),
      totalFootprintSqm: Math.round(toNumber(row.total_footprint_sqm)),
    };
  },

  /**
   * Proximity analysis from hospitals (healthcare) or schools (education) to buildings.
   */
  async analyzeFacilityProximity(
    facilityLayer: 'healthcare' | 'education',
    radiusMeters = 500
  ): Promise<FacilityProximityRow[]> {
    const conn = await ensureLayers(['buildings', facilityLayer]);
    const typeExpr = "COALESCE(NULLIF(f.sub_type, ''), f.category, 'Facility')";
    const result = await conn.query(`
      SELECT
        COALESCE(NULLIF(f.name, ''), CAST(f.id AS VARCHAR), 'Unnamed Facility') AS facility_name,
        ${typeExpr} AS facility_type,
        COUNT(b.id) FILTER (WHERE ST_DWithin(f.geom_utm, b.geom_utm, ${Number(radiusMeters)})) AS buildings_within_radius,
        MIN(ST_Distance(f.geom_utm, b.geom_utm)) AS nearest_building_m
      FROM ${facilityLayer} f
      CROSS JOIN buildings b
      GROUP BY f.id, f.name, ${typeExpr}
      ORDER BY buildings_within_radius DESC, nearest_building_m ASC
      LIMIT 30;
    `);
    return rowsFromArrow(result).map((r) => ({
      facilityName: String(r.facility_name ?? 'Unnamed Facility'),
      facilityType: String(r.facility_type ?? facilityLayer),
      buildingsWithinRadius: toNumber(r.buildings_within_radius),
      nearestBuildingM:
        r.nearest_building_m === null || r.nearest_building_m === undefined
          ? null
          : Math.round(toNumber(r.nearest_building_m) * 10) / 10,
    }));
  },

  /**
   * Calculate road network lengths (km) directly from geometry in EPSG:32643.
   */
  async computeRoadLengths(): Promise<RoadLengthRow[]> {
    const conn = await ensureLayers(['roads']);
    const result = await conn.query(`
      SELECT
        COALESCE(NULLIF(category, ''), NULLIF(highway, ''), 'Unclassified') AS category,
        COUNT(*) AS segment_count,
        SUM(ST_Length(geom_utm)) / 1000.0 AS total_length_km,
        COALESCE(AVG(lanes), 2) AS avg_lanes
      FROM roads
      GROUP BY 1
      ORDER BY total_length_km DESC;
    `);
    return rowsFromArrow(result).map((r) => ({
      category: String(r.category ?? 'Unclassified'),
      segmentCount: toNumber(r.segment_count),
      totalLengthKm: Math.round(toNumber(r.total_length_km) * 100) / 100,
      avgLanes: Math.round(toNumber(r.avg_lanes) * 10) / 10,
    }));
  },

  /**
   * Land-use area (hectares) and intersecting building counts.
   */
  async computeLandUseStats(): Promise<LandUseStatRow[]> {
    const conn = await ensureLayers(['landuse', 'buildings']);
    const result = await conn.query(`
      WITH poly_zones AS (
        SELECT
          id,
          COALESCE(NULLIF(landuse, ''), category, 'other') AS landuse_type,
          geom_utm,
          ST_Area(geom_utm) AS area_sqm
        FROM landuse
        WHERE ST_GeometryType(geom) IN ('POLYGON', 'MULTIPOLYGON')
      ),
      zone_totals AS (
        SELECT
          landuse_type,
          COUNT(*) AS zone_count,
          SUM(area_sqm) / 10000.0 AS total_area_ha
        FROM poly_zones
        GROUP BY 1
      ),
      bld_hits AS (
        SELECT
          z.landuse_type,
          COUNT(DISTINCT b.id) AS intersecting_buildings
        FROM poly_zones z
        JOIN buildings b ON ST_Intersects(z.geom_utm, b.geom_utm)
        GROUP BY 1
      )
      SELECT
        zt.landuse_type,
        zt.zone_count,
        zt.total_area_ha,
        COALESCE(bh.intersecting_buildings, 0) AS intersecting_buildings
      FROM zone_totals zt
      LEFT JOIN bld_hits bh ON zt.landuse_type = bh.landuse_type
      ORDER BY zt.total_area_ha DESC;
    `);
    return rowsFromArrow(result).map((r) => ({
      landuseType: String(r.landuse_type ?? 'other'),
      zoneCount: toNumber(r.zone_count),
      totalAreaHa: Math.round(toNumber(r.total_area_ha) * 100) / 100,
      intersectingBuildings: toNumber(r.intersecting_buildings),
    }));
  },

  /**
   * Spatial intersection: buildings and roads within `bufferMeters` of water/drainage features.
   */
  async queryWaterProximityIntersections(bufferMeters = 100): Promise<WaterBufferIntersectionRow[]> {
    const conn = await ensureLayers(['water', 'buildings', 'roads']);
    const buf = Number(bufferMeters);
    const result = await conn.query(`
      WITH bld_hits AS (
        SELECT
          'building' AS layer,
          CAST(b.id AS VARCHAR) AS feature_id,
          COALESCE(NULLIF(b.name, ''), CAST(b.id AS VARCHAR)) AS feature_name,
          COALESCE(NULLIF(b.building_type, ''), 'building') AS feature_type,
          COALESCE(NULLIF(w.name, ''), NULLIF(w.type, ''), CAST(w.id AS VARCHAR)) AS water_name,
          MIN(ST_Distance(b.geom_utm, w.geom_utm)) AS distance_m
        FROM buildings b
        JOIN water w ON ST_DWithin(b.geom_utm, w.geom_utm, ${buf})
        GROUP BY 2, 3, 4, 5
      ),
      rd_hits AS (
        SELECT
          'road' AS layer,
          CAST(r.id AS VARCHAR) AS feature_id,
          COALESCE(NULLIF(r.name, ''), CAST(r.id AS VARCHAR)) AS feature_name,
          COALESCE(NULLIF(r.category, ''), 'road') AS feature_type,
          COALESCE(NULLIF(w.name, ''), NULLIF(w.type, ''), CAST(w.id AS VARCHAR)) AS water_name,
          MIN(ST_Distance(r.geom_utm, w.geom_utm)) AS distance_m
        FROM roads r
        JOIN water w ON ST_DWithin(r.geom_utm, w.geom_utm, ${buf})
        GROUP BY 2, 3, 4, 5
      )
      SELECT * FROM bld_hits
      UNION ALL
      SELECT * FROM rd_hits
      ORDER BY distance_m ASC
      LIMIT 40;
    `);
    return rowsFromArrow(result).map((r) => ({
      layer: r.layer === 'road' ? 'road' : 'building',
      featureId: String(r.feature_id ?? ''),
      featureName: String(r.feature_name ?? ''),
      featureType: String(r.feature_type ?? ''),
      waterName: String(r.water_name ?? 'Waterbody'),
      distanceM: Math.round(toNumber(r.distance_m) * 10) / 10,
    }));
  },

  /**
   * Run a read-only SQL query after ensuring all core layers are registered.
   */
  async runReadOnlyQuery(sql: string): Promise<{ columns: string[]; rows: Record<string, unknown>[]; elapsedMs: number }> {
    const trimmed = sql.trim().replace(/;+$/, '');
    if (!/^(SELECT|WITH)\b/i.test(trimmed)) {
      throw new Error('Only read-only SELECT or WITH queries are permitted.');
    }
    const conn = await ensureLayers([
      'buildings',
      'roads',
      'healthcare',
      'education',
      'landuse',
      'parks',
      'water',
    ]);
    const t0 = performance.now();
    const table = await conn.query(trimmed);
    const elapsedMs = Math.round(performance.now() - t0);
    const rows = rowsFromArrow(table);
    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
    return { columns, rows: rows.slice(0, 100), elapsedMs };
  },
};
