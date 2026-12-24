import React, { useState } from 'react';
import { CesiumMap } from '../components/map/CesiumMap';
import { CinematicHudOverlay } from '../components/map/CinematicHudOverlay';
import { MapLayerControls } from '../components/map/MapLayerControls';
import { BuildingDetailPanel } from '../components/panels/BuildingDetailPanel';
import { RoadDetailPanel } from '../components/panels/RoadDetailPanel';
import { InfrastructureDetailPanel } from '../components/panels/InfrastructureDetailPanel';
import {
  BuildingData,
  CameraPresetKey,
  InfrastructurePoint,
  MapCameraState,
  MapLayerConfig,
  RoadData,
  TimeOfDay,
} from '../types';

interface CityViewPageProps {
  buildings: BuildingData[];
  roads: RoadData[];
  infrastructure: InfrastructurePoint[];
  layerConfig: MapLayerConfig;
  onToggleLayer: (key: keyof MapLayerConfig) => void;
  selectedBuilding: BuildingData | null;
  selectedRoad?: RoadData | null;
  selectedInfrastructure?: InfrastructurePoint | null;
  onSelectBuilding: (building: BuildingData | null) => void;
  onSelectRoad?: (road: RoadData | null) => void;
  onSelectInfrastructure?: (item: InfrastructurePoint | null) => void;
  cameraState: MapCameraState;
  onCameraChange: (cameraState: MapCameraState) => void;
  flyToPresetKey: CameraPresetKey | null;
  onFlyToPreset: (presetKey: CameraPresetKey) => void;
  onSelectBasemap?: (style: 'dark' | 'satellite' | 'osm') => void;
  onSelectTimeOfDay?: (tod: TimeOfDay) => void;
  focusedBuilding: BuildingData | null;
  streetViewBuilding?: BuildingData | null;
  onFocusBuilding: (building: BuildingData) => void;
  onStreetViewBuilding?: (building: BuildingData) => void;
  onFocusInfrastructure?: (item: InfrastructurePoint) => void;
}

export const CityViewPage: React.FC<CityViewPageProps> = ({
  buildings,
  roads,
  infrastructure,
  layerConfig,
  onToggleLayer,
  onSelectBasemap,
  onSelectTimeOfDay,
  selectedBuilding,
  selectedRoad,
  selectedInfrastructure,
  onSelectBuilding,
  onSelectRoad,
  onSelectInfrastructure,
  cameraState,
  onCameraChange,
  flyToPresetKey,
  onFlyToPreset,
  focusedBuilding,
  streetViewBuilding,
  onFocusBuilding,
  onStreetViewBuilding,
  onFocusInfrastructure,
}) => {
  const [showHud, setShowHud] = useState(true);

  return (
    <div className="relative w-full h-full flex-1 overflow-hidden bg-[#0a0d14]">
      {/* 3D Cesium Viewport */}
      <CesiumMap
        buildings={buildings}
        roads={roads}
        infrastructure={infrastructure}
        layerConfig={layerConfig}
        selectedBuilding={selectedBuilding}
        selectedRoad={selectedRoad}
        selectedInfrastructure={selectedInfrastructure}
        onSelectBuilding={onSelectBuilding}
        onSelectRoad={onSelectRoad}
        onSelectInfrastructure={onSelectInfrastructure}
        onCameraChange={onCameraChange}
        flyToPresetKey={flyToPresetKey}
        focusedBuilding={focusedBuilding}
        streetViewBuilding={streetViewBuilding}
      />

      {/* Floating Tokyo-IOC Style Glassmorphic HUD */}
      <CinematicHudOverlay
        buildings={buildings}
        roads={roads}
        infrastructure={infrastructure}
        cameraState={cameraState}
        timeOfDay={layerConfig.timeOfDay || 'dusk'}
        onSelectTimeOfDay={onSelectTimeOfDay}
        onFlyToPreset={onFlyToPreset}
        showHud={showHud}
        onToggleHud={() => setShowHud((prev) => !prev)}
      />

      {/* Floating Layer Controls on Top-Right */}
      <div className="absolute top-4 right-4 z-20">
        <MapLayerControls
          layerConfig={layerConfig}
          onToggleLayer={onToggleLayer}
          onFlyToPreset={onFlyToPreset}
          onSelectBasemap={onSelectBasemap}
        />
      </div>

      {/* Floating Building Detail Drawer when selected */}
      {selectedBuilding && (
        <div className="absolute bottom-6 right-4 z-20 max-w-sm">
          <BuildingDetailPanel
            building={selectedBuilding}
            onClose={() => onSelectBuilding(null)}
            onFocusBuilding={onFocusBuilding}
            onStreetViewBuilding={onStreetViewBuilding}
          />
        </div>
      )}

      {/* Floating Road Detail Drawer when selected */}
      {selectedRoad && (
        <div className="absolute bottom-6 right-4 z-20 max-w-sm">
          <RoadDetailPanel
            road={selectedRoad}
            onClose={() => onSelectRoad?.(null)}
          />
        </div>
      )}

      {/* Floating Infrastructure Detail Drawer when selected */}
      {selectedInfrastructure && (
        <div className="absolute bottom-6 right-4 z-20 max-w-sm">
          <InfrastructureDetailPanel
            infrastructure={selectedInfrastructure}
            onClose={() => onSelectInfrastructure?.(null)}
            onFocus={onFocusInfrastructure}
          />
        </div>
      )}

      {/* Persistent Real OSM Data Attribution Bottom-Left */}
      <div className="absolute bottom-4 left-4 z-20 pointer-events-none">
        <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-lg px-3 py-1.5 text-[10px] font-mono text-slate-300 flex items-center space-x-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          <span>OpenStreetMap (ODbL) · 3,050 Footprints · 1,225 Roads · 231 Infrastructure Assets</span>
        </div>
      </div>
    </div>
  );
};
