# ts-web-app

A small task-list web app written in TypeScript, bundled with Vite. Tasks are saved in the browser's `localStorage`.

## Requirements

Node.js 18 or newer (https://nodejs.org).

## Run

```bash
npm install
npm run dev        # dev server at http://localhost:5173
npm run build      # type-check and build to dist/
npm run preview    # serve the built app
```

## Layout

- `index.html` — page shell
- `src/main.ts` — UI rendering and events
- `src/store.ts` — typed task store with persistence
- `src/style.css` — styles
