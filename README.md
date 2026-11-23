# GURUGRAM DIGITAL TWIN
## Smart City 3D Geospatial Intelligence Platform (GMDA Pilot)

A production-grade 3D Urban Digital Twin for Gurugram, Haryana, India. Designed for urban planners, municipal authorities (Gurugram Metropolitan Development Authority — GMDA), infrastructure engineers, and smart-city integrated command and control centres (ICCC).

---

### Key Capabilities
- **Real OpenStreetMap Geospatial Layers:** Ingests and renders verified OSM GeoJSON datasets covering 3,050 real building footprints, 1,225 highway & road corridors, 85 land use zones, 64 urban parks with boundary vegetation, 19 healthcare centers, 16 educational institutions, 32 transit hubs, and 15 water bodies.
- **Architectural 3D Building Extrusions:** Solid parametric PBR architectural materials responding to sun angle and day/night cycles, differentiated by height provenance (`source-provided`, `levels-derived`, or `estimated`).
- **Road Network Hierarchy:** Ground-clamped paved asphalt corridors differentiating motorways (NH-48 Delhi-Gurugram Expressway), primary arterials (Cyber City ring roads, Golf Course Road), sector roads, and residential connectors.
- **Urban Vegetation & Water Modeling:** Procedural 3D canopy ellipsoids generated strictly within verified park polygon bounds; specular water surface shaders on lakes and drainage channels.
- **Zero-Paid-API-Key Architecture:** Operates with zero paid cloud API subscriptions or Cesium Ion tokens. Integrates watermark-free Esri World Dark Gray Canvas, Esri High-Resolution Satellite, and OpenStreetMap basemaps with proper ODbL attribution.
- **Dynamic Feature Selection:** Full inspection drawer for buildings, roads, and municipal infrastructure displaying OSM IDs, height metadata, occupancy estimations, and raw tags.
- **Optimized Performance:** 60 FPS rendering optimized for Apple Silicon MacBooks (8GB RAM).

---

### Geospatial Layer Architecture
| Layer | Features | Source | Rendering Method |
|---|---|---|---|
| **Buildings** | 3,050 | OpenStreetMap (ODbL) | 3D extruded solid polygons with height provenance styling |
| **Roads** | 1,225 | OpenStreetMap (ODbL) | Clamped polylines with hierarchical asphalt widths |
| **Land Use** | 85 | OpenStreetMap / GMDA | Subtle zoned tint polygons without visual occlusion |
| **Parks & Greenery** | 64 | OpenStreetMap (ODbL) | Turf polygon fill + bounded procedural 3D canopy ellipsoids |
| **Healthcare** | 19 | OpenStreetMap (ODbL) | Distance-filtered POI pins, labels & facility footprints |
| **Education** | 16 | OpenStreetMap (ODbL) | Collegiate pins, labels & campus boundary polygons |
| **Public Transit** | 32 | OpenStreetMap (ODbL) | Rapid Metro & Delhi Metro tracks, station pins & labels |
| **Water Bodies** | 15 | OpenStreetMap (ODbL) | Specular water polygons & directional drainage glow lines |
| **GMDA Boundary** | 1 | GMDA Master Plan 2031 | Cyan perimeter guideline with alpha fill |

---

### Technology Stack
- **Framework:** React 18 + TypeScript + Vite
- **3D Geospatial Engine:** CesiumJS (`cesium` + `vite-plugin-cesium`)
- **Styling:** Tailwind CSS (Dark Command Centre theme)
- **Icons:** Lucide React
- **Data Visualizations:** Recharts

---

### Local Development Setup

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Start Development Server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

3. **Production Build:**
   ```bash
   npm run build
   ```


