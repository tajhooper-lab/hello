# ts-web-app

A small task-list web app written in TypeScript, bundled with Vite. Tasks are saved in the browser's `localStorage`.

Live at https://tajhooper-lab.github.io/hello/ (deployed by GitHub Actions on every push to `main`).

## Features

- Add, complete and delete tasks; completed tasks move to the Done list and leave every other view
- Optional due dates; overdue tasks are flagged
- **Calendar** tab: month view showing tasks on their dates; click a day to see or add tasks for it
- **Future** tab: upcoming tasks grouped by date
- Light and dark mode (follows your system setting until you pick one)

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
- `src/dates.ts` — local date keys and formatting
- `src/calendar.ts` — month grid
- `src/theme.ts` — dark mode toggle
- `src/style.css` — styles
