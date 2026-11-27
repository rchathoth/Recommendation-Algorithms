# The Similarity Lab

A six-chapter interactive lesson on how vector geometry can turn movie preferences into recommendations.

## Run locally

Install dependencies with `npm ci`, then run `npm run dev` and open the local URL printed by Vite. Use `npm run build` for a type-checked production build and `npm run preview` to serve that build locally.

The lesson runs entirely in the browser. Three.js renders the orbitable plots, SVG illustrates angles, and KaTeX renders the worked equations. The preferences in chapters one and five share the same state. The movie data and vector calculations live in `src/movies.ts` and `src/math.ts`.

Use the arrow keys to orbit either 3D plot while it has focus. The plus and minus keys zoom, and the plot also provides buttons for zooming and resetting the camera.
