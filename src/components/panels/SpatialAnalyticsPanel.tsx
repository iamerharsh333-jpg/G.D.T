import React, { useState } from 'react';
import {
  Database,
  Play,
  Loader2,
  Building2,
  HeartPulse,
  Route,
  Map as MapIcon,
  Droplets,
  Terminal,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  spatialAnalyticsService,
  ZoneBuildingCountRow,
  BboxSummary,
  FacilityProximityRow,
  RoadLengthRow,
  LandUseStatRow,
  WaterBufferIntersectionRow,
  SpatialEngineStatus,
} from '../../services/spatialAnalyticsService';

type AnalyticsTab = 'zones' | 'proximity' | 'roads' | 'landuse' | 'water';

const BBOX_PRESETS: Record<string, { label: string; coords: [number, number, number, number] }> = {
  cybercity: { label: 'DLF Cyber City Core', coords: [77.082, 28.489, 77.098, 28.501] },
  udyogvihar: { label: 'Udyog Vihar Industrial', coords: [77.072, 28.494, 77.091, 28.511] },
  corridor: { label: 'Full Gurugram Dataset Extent', coords: [77.055, 28.465, 77.125, 28.525] },
};

export const SpatialAnalyticsPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('zones');
  const [status, setStatus] = useState<SpatialEngineStatus>(spatialAnalyticsService.getStatus());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);

  // Controls
  const [zoneLayer, setZoneLayer] = useState<'landuse' | 'parks'>('landuse');
  const [bboxPreset, setBboxPreset] = useState<string>('cybercity');
  const [facilityLayer, setFacilityLayer] = useState<'healthcare' | 'education'>('healthcare');
  const [radiusMeters, setRadiusMeters] = useState<number>(500);
  const [waterBufferM, setWaterBufferM] = useState<number>(100);
  const [customSql, setCustomSql] = useState<string>(
    `SELECT category, COUNT(*) AS segments, ROUND(SUM(ST_Length(geom_utm))/1000, 2) AS km\nFROM roads\nGROUP BY 1\nORDER BY km DESC;`
  );

  // Results
  const [zoneRows, setZoneRows] = useState<ZoneBuildingCountRow[]>([]);
  const [bboxSummary, setBboxSummary] = useState<BboxSummary | null>(null);
  const [proximityRows, setProximityRows] = useState<FacilityProximityRow[]>([]);
  const [roadRows, setRoadRows] = useState<RoadLengthRow[]>([]);
  const [landUseRows, setLandUseRows] = useState<LandUseStatRow[]>([]);
  const [waterRows, setWaterRows] = useState<WaterBufferIntersectionRow[]>([]);
  const [customResult, setCustomResult] = useState<{
    columns: string[];
    rows: Record<string, unknown>[];
  } | null>(null);

  const runTask = async (fn: () => Promise<void>) => {
    setLoading(true);
    setError(null);
    const t0 = performance.now();
    try {
      await fn();
      setElapsedMs(Math.round(performance.now() - t0));
      setStatus(spatialAnalyticsService.getStatus());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRunActiveTab = () =>
    runTask(async () => {
      if (activeTab === 'zones') {
        const [zones, bbox] = await Promise.all([
          spatialAnalyticsService.countBuildingsInZones(zoneLayer),
          spatialAnalyticsService.queryBoundingBox(...BBOX_PRESETS[bboxPreset].coords),
        ]);
        setZoneRows(zones);
        setBboxSummary(bbox);
      } else if (activeTab === 'proximity') {
        setProximityRows(
          await spatialAnalyticsService.analyzeFacilityProximity(facilityLayer, radiusMeters)
        );
      } else if (activeTab === 'roads') {
        setRoadRows(await spatialAnalyticsService.computeRoadLengths());
      } else if (activeTab === 'landuse') {
        setLandUseRows(await spatialAnalyticsService.computeLandUseStats());
      } else if (activeTab === 'water') {
        setWaterRows(await spatialAnalyticsService.queryWaterProximityIntersections(waterBufferM));
      }
    });

  const handleRunCustomSql = () =>
    runTask(async () => {
      const res = await spatialAnalyticsService.runReadOnlyQuery(customSql);
      setCustomResult({ columns: res.columns, rows: res.rows });
    });

  return (
    <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <Database className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-slate-100 font-mono uppercase">
              In-Browser Spatial Analytics (DuckDB-WASM Spatial)
            </h2>
            {status.spatialLoaded ? (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/60 flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>WASM READY ({status.loadedLayers.length} LAYERS)</span>
              </span>
            ) : (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                LAZY-LOADED ON DEMAND
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            Client-side SQL over real /data/*.geojson layers using EPSG:32643 (UTM 43N) — adapted from opengeos/GeoLibre (MIT)
          </p>
        </div>

        <button
          onClick={handleRunActiveTab}
          disabled={loading}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-mono transition"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
          <span>{loading ? 'Running DuckDB-WASM...' : 'Run Spatial Query'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'zones', label: 'Zone & BBox Counts', icon: Building2 },
          { id: 'proximity', label: 'Hospital & School Proximity', icon: HeartPulse },
          { id: 'roads', label: 'Road Lengths (km)', icon: Route },
          { id: 'landuse', label: 'Land-Use Stats', icon: MapIcon },
          { id: 'water', label: 'Drainage Buffer & SQL', icon: Droplets },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id as AnalyticsTab)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition ${
              activeTab === id
                ? 'bg-cyan-950/70 border-cyan-500/60 text-cyan-300'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Controls per tab */}
      <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-slate-900/70 border border-slate-800 text-xs font-mono">
        {activeTab === 'zones' && (
          <>
            <label className="flex items-center space-x-2 text-slate-300">
              <span>Zone Layer:</span>
              <select
                value={zoneLayer}
                onChange={(e) => setZoneLayer(e.target.value as 'landuse' | 'parks')}
                className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100"
              >
                <option value="landuse">landuse.geojson</option>
                <option value="parks">parks.geojson</option>
              </select>
            </label>
            <label className="flex items-center space-x-2 text-slate-300">
              <span>Area BBox:</span>
              <select
                value={bboxPreset}
                onChange={(e) => setBboxPreset(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100"
              >
                {Object.entries(BBOX_PRESETS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        {activeTab === 'proximity' && (
          <>
            <label className="flex items-center space-x-2 text-slate-300">
              <span>Facility Layer:</span>
              <select
                value={facilityLayer}
                onChange={(e) => setFacilityLayer(e.target.value as 'healthcare' | 'education')}
                className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100"
              >
                <option value="healthcare">Hospitals & Clinics (healthcare.geojson)</option>
                <option value="education">Schools & Institutes (education.geojson)</option>
              </select>
            </label>
            <label className="flex items-center space-x-2 text-slate-300">
              <span>Search Radius:</span>
              <select
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(Number(e.target.value))}
                className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100"
              >
                <option value={250}>250 m</option>
                <option value={500}>500 m</option>
                <option value={1000}>1,000 m</option>
              </select>
            </label>
          </>
        )}

        {activeTab === 'roads' && (
          <span className="text-slate-400">
            Computes ST_Length(geom_utm)/1000 directly from roads.geojson (1,225 features) in EPSG:32643.
          </span>
        )}

        {activeTab === 'landuse' && (
          <span className="text-slate-400">
            Computes polygon area (hectares) and intersecting building counts across landuse.geojson.
          </span>
        )}

        {activeTab === 'water' && (
          <label className="flex items-center space-x-2 text-slate-300">
            <span>Water/Drainage Buffer:</span>
            <select
              value={waterBufferM}
              onChange={(e) => setWaterBufferM(Number(e.target.value))}
              className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100"
            >
              <option value={50}>50 m</option>
              <option value={100}>100 m</option>
              <option value={250}>250 m</option>
            </select>
          </label>
        )}

        {elapsedMs !== null && (
          <span className="ml-auto text-[11px] text-emerald-400">
            Executed in {elapsedMs} ms
          </span>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-xs font-mono flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results */}
      {activeTab === 'zones' && bboxSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            <span className="text-slate-400 text-[10px] block">BBOX BUILDINGS</span>
            <span className="text-cyan-400 font-bold text-sm">{bboxSummary.buildingCount.toLocaleString()}</span>
          </div>
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            <span className="text-slate-400 text-[10px] block">BBOX ROADS</span>
            <span className="text-indigo-400 font-bold text-sm">{bboxSummary.roadCount.toLocaleString()}</span>
          </div>
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            <span className="text-slate-400 text-[10px] block">HEALTHCARE</span>
            <span className="text-rose-400 font-bold text-sm">{bboxSummary.healthcareCount}</span>
          </div>
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            <span className="text-slate-400 text-[10px] block">EDUCATION</span>
            <span className="text-amber-400 font-bold text-sm">{bboxSummary.educationCount}</span>
          </div>
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            <span className="text-slate-400 text-[10px] block">FOOTPRINT SUM</span>
            <span className="text-emerald-400 font-bold text-sm">
              {Math.round(bboxSummary.totalFootprintSqm / 1000).toLocaleString()}k m²
            </span>
          </div>
        </div>
      )}

      {activeTab === 'zones' && zoneRows.length > 0 && (
        <div className="overflow-x-auto max-h-64 overflow-y-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-900 text-slate-400 sticky top-0">
              <tr>
                <th className="p-2">Zone Name</th>
                <th className="p-2">Type</th>
                <th className="p-2 text-right">Buildings</th>
                <th className="p-2 text-right">Footprint (m²)</th>
                <th className="p-2 text-right">Avg Height (m)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {zoneRows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-900/50">
                  <td className="p-2 text-slate-200">{r.zoneName}</td>
                  <td className="p-2 text-slate-400">{r.zoneType}</td>
                  <td className="p-2 text-right text-cyan-400 font-semibold">{r.buildingCount}</td>
                  <td className="p-2 text-right text-slate-300">{r.totalFootprintSqm.toLocaleString()}</td>
                  <td className="p-2 text-right text-slate-300">{r.avgHeightM}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'proximity' && proximityRows.length > 0 && (
        <div className="overflow-x-auto max-h-64 overflow-y-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-900 text-slate-400 sticky top-0">
              <tr>
                <th className="p-2">Facility Name</th>
                <th className="p-2">Category</th>
                <th className="p-2 text-right">Buildings ≤ {radiusMeters}m</th>
                <th className="p-2 text-right">Nearest Building (m)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {proximityRows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-900/50">
                  <td className="p-2 text-slate-200">{r.facilityName}</td>
                  <td className="p-2 text-slate-400">{r.facilityType}</td>
                  <td className="p-2 text-right text-cyan-400 font-semibold">{r.buildingsWithinRadius}</td>
                  <td className="p-2 text-right text-emerald-400">
                    {r.nearestBuildingM !== null ? `${r.nearestBuildingM} m` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'roads' && roadRows.length > 0 && (
        <div className="overflow-x-auto max-h-64 overflow-y-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-900 text-slate-400 sticky top-0">
              <tr>
                <th className="p-2">Road Category</th>
                <th className="p-2 text-right">Segments</th>
                <th className="p-2 text-right">Computed Length (km)</th>
                <th className="p-2 text-right">Avg Lanes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {roadRows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-900/50">
                  <td className="p-2 text-slate-200">{r.category}</td>
                  <td className="p-2 text-right text-slate-300">{r.segmentCount}</td>
                  <td className="p-2 text-right text-cyan-400 font-semibold">{r.totalLengthKm} km</td>
                  <td className="p-2 text-right text-slate-400">{r.avgLanes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'landuse' && landUseRows.length > 0 && (
        <div className="overflow-x-auto max-h-64 overflow-y-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-900 text-slate-400 sticky top-0">
              <tr>
                <th className="p-2">Land-Use Type</th>
                <th className="p-2 text-right">Polygons</th>
                <th className="p-2 text-right">Area (ha)</th>
                <th className="p-2 text-right">Intersecting Buildings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {landUseRows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-900/50">
                  <td className="p-2 text-slate-200">{r.landuseType}</td>
                  <td className="p-2 text-right text-slate-300">{r.zoneCount}</td>
                  <td className="p-2 text-right text-emerald-400 font-semibold">{r.totalAreaHa} ha</td>
                  <td className="p-2 text-right text-cyan-400">{r.intersectingBuildings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'water' && (
        <div className="space-y-4">
          {waterRows.length > 0 && (
            <div className="overflow-x-auto max-h-48 overflow-y-auto border border-slate-800 rounded-lg">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-900 text-slate-400 sticky top-0">
                  <tr>
                    <th className="p-2">Layer</th>
                    <th className="p-2">Feature</th>
                    <th className="p-2">Water / Drainage Feature</th>
                    <th className="p-2 text-right">Distance (m)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {waterRows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-900/50">
                      <td className="p-2 uppercase text-indigo-300">{r.layer}</td>
                      <td className="p-2 text-slate-200">{r.featureName}</td>
                      <td className="p-2 text-slate-400">{r.waterName}</td>
                      <td className="p-2 text-right text-amber-400">{r.distanceM} m</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Read-only SQL scratchpad */}
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-300 flex items-center space-x-1.5">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                <span>Spatial SQL Scratchpad (tables: buildings, roads, healthcare, education, landuse, parks, water)</span>
              </span>
              <button
                onClick={handleRunCustomSql}
                disabled={loading}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-cyan-600 text-slate-200 text-[11px] font-mono border border-slate-700"
              >
                Execute SQL
              </button>
            </div>
            <textarea
              value={customSql}
              onChange={(e) => setCustomSql(e.target.value)}
              rows={3}
              className="w-full bg-[#0a0d14] border border-slate-800 rounded p-2 text-xs font-mono text-cyan-200 focus:outline-none focus:border-cyan-600"
            />
            {customResult && customResult.rows.length > 0 && (
              <div className="overflow-x-auto max-h-40 overflow-y-auto border border-slate-800 rounded">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead className="bg-slate-800 text-slate-300">
                    <tr>
                      {customResult.columns.map((c) => (
                        <th key={c} className="p-1.5">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {customResult.rows.map((row, idx) => (
                      <tr key={idx}>
                        {customResult.columns.map((c) => (
                          <td key={c} className="p-1.5 text-slate-300">
                            {String(row[c] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
