# Containers

Procedural 3D container designer. Adjust dimensions, wall thickness, and corner radius, preview in real‑time, and export STL for printing.

## Features
- Parametric controls for width, length, depth, radius, and wall thickness (inches)
- Material color selection
- Scale reference objects for size comparison
- Save/load designs in browser local storage
- STL export from the 3D scene

## Tech
- React + Vite
- Three.js with @react-three/fiber and @react-three/drei
- Tailwind CSS + Radix UI

## Getting Started
```bash
npm install
npm run dev
```
Open the URL printed in the terminal (default: http://localhost:5173).

## Scripts
```bash
npm run dev      # start Vite dev server
npm run build    # production build
npm run start    # preview production build
npm run check    # typecheck
```

## Notes
- Units are inches.
- Designs are stored locally in your browser.
