# ParkBuilder 3D Experience Blueprint — 5-Step Next-Gen Upgrade

## Overview
This blueprint defines the architecture, design system, rendering pipeline, and interaction paradigms to elevate the **ParkBuilder 3D Configurator** into an elite, architectural-grade 3D park design platform.

---

## The 5 Core Step Upgrades

### Step 1: High-Detail Architectural 3D Objects & Procedural Units
- **End of "Paint Boxes"**: Replace basic solid color blocks with realistic procedural architectural geometries featuring sloped pitch roofs, glass windows, wooden timber cladding textures, outdoor decks, solar panels, and realistic foliage.
- **GLB Integration**: Seamlessly integrate the 8 existing high-quality Madino GLB assets alongside procedurally styled 3D models for Lodges, Chalets, Glamping Tents, Sanitary Blocks, Sauna/Wellness pods, Pathways, Asphalt/Gravel roads, and Water features.
- **Preset Parks**: Offer instant loadable templates:
  1. *Veluwe Bosresort* (Forest environment with pinewood lodges, organic gravel paths, surrounding pine trees)
  2. *Duin & Strand Park* (Coastal sand dune environment with modern white/timber beach chalets)
  3. *Meerzicht Wellness Park* (Waterfront resort with glamping tents, wooden boardwalks, and sauna pods)
  4. *Eigen Plattegrond / DXF Import* (Custom user site plan with calibrated scale).

### Step 2: Direct In-Scene 3D Manipulation (Select, Drag, Rotate, Scale, Duplicate, Snap)
- **Direct 3D Raycasting & Gizmo System**: Click any object directly inside the 3D canvas to activate a ground-projected position ring, rotation handle, and action menu.
- **Ground-Plane Dragging**: Drag objects smoothly across the terrain in 3D space with real-time snap lines to grid or adjacent building edges.
- **Rotation Wheel**: 15° snap rotation hotkeys and smooth radial drag handle directly in 3D.
- **Duplication & Shortcuts**: One-click duplicate (Cmd/Ctrl + D), delete (Backspace/Del), height adjustment, and locked layer toggles.

### Step 3: Photorealistic Materials, Lighting, Water & DXF Wall Extrusions
- **PBR Material Pipeline**: Roughness, metalness, bump textures for wood grain, brickwork, grass, gravel, and asphalt.
- **Animated Water Shader**: Reflective, moving water material for ponds, canals, and swimming pools.
- **Dynamic Lighting & Shadow Engine**: Directional light acting as realistic sun with soft shadow maps, ambient occlusion simulation, and real-time time-of-day slider (Morning, High Noon, Golden Hour Sunset, Dusk with warm outdoor LED lighting).
- **DXF 3D Extrusion**: Render DXF CAD layers as clean 3D wall extrusions or ground line overlays with customizable wall height (e.g. 2.6m) and material finishes.

### Step 4: Metric Precision Inspector, Snapping & Live 2D/3D Synchronization
- **Metric Inspector**: Hover and selection bounds show exact width (W), length (L), and height (H) in meters, surface area (m²), and distance to nearest boundary.
- **Snapping Engine**: 1m / 0.5m grid snapping, 90°/45° angle alignment, and edge-to-edge alignment guides.
- **Dual-Way 2D <-> 3D Live Sync**: Moving or rotating an object in 3D instantly updates the 2D plan and vice-versa without re-rendering the full scene.

### Step 5: Cinematic Viewpoints, Sun Presentation Mode & Clean UI Overlays
- **Camera Viewport Presets**:
  - *Isometric 3D* (Classic architectural perspective)
  - *Top-Down 2D Plan* (Orthographic alignment view)
  - *First-Person Walkthrough* (WASD / Arrow key navigation at 1.7m eye-level)
  - *Cinematic Orbit / Fly-through* (Smooth continuous presentation rotation)
- **Clean Presentation Mode**: One-click toggle that auto-hides editing sidebars, toolbar, and gizmos, providing a full-screen, high-resolution architectural presentation mode for client pitches with quote lead generation CTAs.

---

## UI/UX Layout & Component Architecture

### Layout Structure
1. **Header Toolbar**: Minimalist glassmorphism top bar containing:
   - Back button & Project title editor
   - Scale indicator & Calibration tool trigger
   - Mode toggles: 2D Design View vs 3D Interactive View
   - Viewport Presets (Iso, Top, Walk, Presentation)
   - DXF Layer control modal trigger
   - Project Actions (New, Open, Save, Quote Request)
2. **Left Palette Sidebar**:
   - Categorized tabs: *Gebouwen & Accommodaties*, *Wellness & Recreatie*, *Infrastructuur & Wegen*, *Groen & Landschap*.
   - Item Cards with live 3D preview badges, supplier tags, and dimensions.
3. **Center Main Canvas Stage**:
   - High-DPR Three.js WebGL canvas with grass ground texture, grid, water features, dynamic shadow map, and DXF vector overlays.
   - Interactive 3D selection ring and ground-space gizmos.
4. **Right Contextual Property & Metric Inspector Panel**:
   - Appears upon selecting an element in 2D or 3D view.
   - Real-time adjustment for label, supplier, dimensions (W×D×H), rotation, color tint, height offset, snap locks, and supplier match suggestions.

---

## Data Test-ID Mapping Strategy
All interactive elements carry strict `data-testid` attributes:
- Page container: `data-testid="park-builder-page"`
- Navigation: `data-testid="pb-back"`, `data-testid="pb-name"`, `data-testid="pb-scale"`, `data-testid="pb-calibrate"`
- View Toggles: `data-testid="pb-view-2d"`, `data-testid="pb-view-3d"`, `data-testid="pb-preset-veluwe"`, `data-testid="pb-preset-duin"`, `data-testid="pb-preset-meerzicht"`
- 3D Viewport Controls: `data-testid="pb-camera-iso"`, `data-testid="pb-camera-top"`, `data-testid="pb-camera-fp"`, `data-testid="pb-presentation-toggle"`
- Palette & Items: `data-testid="pb-palette"`, `data-testid="pb-tab-gebouwen"`, `data-testid="pb-add-[item_key]"`
- Canvas: `data-testid="pb-canvas"`, `data-testid="pb-3d"`
- Inspector: `data-testid="pb-props"`, `data-testid="pb-prop-w"`, `data-testid="pb-prop-h"`, `data-testid="pb-prop-rot"`, `data-testid="pb-delete"`, `data-testid="pb-duplicate"`
- Quote Flow: `data-testid="pb-request-quote"`, `data-testid="pb-quote-modal"`, `data-testid="pb-quote-submit"`
