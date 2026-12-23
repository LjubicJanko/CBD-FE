# CLAUDE.md - Project Guide for CBD-FE (order-tracker-fe)

## Project Overview
Order tracking and management SPA for a business called CBD. Built with React 18 + TypeScript + Vite. Deployed on Vercel.

## Commands
- `npm run dev`, Start dev server (Vite, port 5173)
- `npm run build`, TypeScript check + Vite production build (`tsc -b && vite build`)
- `npm run lint`, ESLint (flat config, ESLint 9)
- `npm run preview`, Preview production build locally
- `npm test`, Run the Vitest tests once (`vitest run`)

## Architecture

### Tech Stack
- **React 18** with TypeScript (strict mode)
- **Vite 5** as build tool
- **React Router v6** (`createBrowserRouter`) for routing
- **Styled-Components** for styling (with MUI components)
- **React Context API** for state management (no Redux/Zustand)
- **Axios** for HTTP requests
- **Formik + Yup** for form handling/validation
- **react-i18next** for internationalization (fallback language: Serbian `rs`)
- **Day.js** for date handling

### Project Structure
```
src/
├── api/                  # Axios clients + service layer
│   ├── client.tsx        # Public API client
│   ├── privateClient.tsx # Authenticated client (Bearer token, 498 interceptor)
│   └── services/         # API services (auth, orders, profile, banner)
├── components/           # Reusable UI components
├── pages/                # Page-level components (dashboard, login, home, etc.)
├── store/                # Context providers (Auth, Orders, Banner, Snackbar, Router)
├── hooks/                # Custom hooks (useHasPrivilege, usePagination, etc.)
├── services/             # Utilities (localStorage, event bus)
├── types/                # TypeScript type definitions
├── util/                 # Constants, breakpoints, status mappings
├── styles/               # Theme definition + styled.d.ts
├── i18n.js               # i18next config
└── main.tsx              # Entry point
```

### File Naming Conventions
- Components: `ComponentName.component.tsx`
- Styles: `ComponentName.styles.tsx` (some files have typo `.styes.tsx`)
- Context: `Entity.context.ts`
- Provider: `Entity.provider.tsx`
- Types: `PascalCase.ts` in `/types`

### Component Pattern
Each component is a folder containing its `.component.tsx` and `.styles.tsx` files. Styled-components are defined in the styles file and imported into the component.

### State Management
Five Context providers wrap the app in `App.tsx`:
- **AuthProvider**, login/logout, token management, listens to auth bus for token expiry
- **OrdersProvider**, orders CRUD, pagination, status history, payments
- **BannerProvider**, active banner management
- **SnackbarProvider**, toast notifications via MUI Snackbar
- **CBDRouter**, route definitions with public/private layout split

### Routing
- Public routes: `/`, `/track`, `/order-extension`, `/login`
- Private routes: `/dashboard`, `/createOrder`, `/profile` (protected by privilege checks)
- `PrivateRouteWrapper` guards authenticated routes
- `ProtectedRoute` checks specific user privileges

### API Layer
- Public client: `src/api/client.tsx` (base URL from `VITE_API_URL`)
- Private client: `src/api/privateClient.tsx` (adds Authorization header, handles 498 token expiry)
- Services in `src/api/services/` call the clients and return typed responses

### Styling
- **Theme**: dark background `#2F2F2F`, accent lime `#D4FF00` (defined in `src/styles/theme.ts`)
- Styled-components with `DefaultTheme` extension in `src/styles/styled.d.ts`
- Global styles in `src/globalStyles.ts` (scrollbar, MUI overrides, layout)
- Responsive breakpoints in `src/util/breakpoints.ts`
- BEM class naming used alongside styled-components
- **Known limitation**: `SECONDARY_1/2/3` (primary/muted/subtle text) are tenant-overridable brand colors (see `TenantDetailsForm`'s color pickers), but the same three tokens are also reused across ~50 style files as fill/border colors, not just text, e.g. `ConfirmModal.styles.tsx` fills its container with `SECONDARY_2` and draws its heading in `SECONDARY_1`, `TenantDetailsForm.styles.tsx`'s disabled Save button fills with `SECONDARY_3` and colors its text `PRIMARY_1`, `ShareLink.styles.tsx`'s QR container fills with `SECONDARY_1`. The contrast validation in `TenantDetailsForm` only checks each tier against the tenant's `backgroundColor` (and against the tier above it); it does NOT check every actual on-screen fill+text pairing, so a tenant can pick colors that pass validation and look fine in the live `/profile` preview, yet render illegibly (or, for the QR case, make the code unscannable) in a modal/panel that isn't visible while editing. Accepted as a known risk rather than fixed; a real fix would require splitting these tokens by semantic role (text vs. fill/border) across the whole app, a larger refactor than the color-picker feature itself.

### Environment
- `VITE_API_URL`, backend API base URL (accessed via `import.meta.env.VITE_API_URL`)
- `VITE_TENANT_SLUG`, default tenant slug for the public home page link and the legacy `/track?id=` redirect. When unset, the home page hides the order-extension entry point.
- `VITE_LOCAL_SCAN_ORIGIN`, dev-only (gated on `import.meta.env.DEV`, never applies to a production build). Overrides the origin encoded into the printed attendance QR code (`src/pages/locations/Locations.page.tsx`), which otherwise defaults to `window.location.origin`. Needed because a phone camera can't resolve `localhost`, set it to your machine's LAN address (e.g. `http://192.168.1.14:5173`, matching whatever port `npm run dev` reports) to test the scan flow from a real device.
- Translations are loaded at runtime from the remote repo `ljubicjanko.github.io/CBD-Locales` (see `src/i18n.js`). `public/locales/{en,rs}/translation.json` is no longer served but is kept identical to `CBD-Locales`. Every change that adds or changes a key also opens a `CBD-Locales` PR with the same keys (squashed, assigned to the user), merged no later than the code that uses them. Merging to `CBD-Locales` `main` publishes automatically via GitHub Pages ("pages build and deployment"); the live site can lag ~10 minutes because of Pages caching, and no CBD-FE redeploy is needed.

## Code Style
- **Prettier**: single quotes, 4-space tabs, trailing commas (es5), semicolons
- **ESLint**: flat config with typescript-eslint recommended + react-hooks + react-refresh
- **TypeScript**: strict mode, no unused locals/parameters, no fallthrough cases
- **Imports**: ES module style, barrel exports via `index.ts` in components
- **Comments**: none. Names, types and tests carry the meaning. Only `comment-sicko`'s keep list survives (license headers, quirks forced by something outside our code, style-only lint suppressions, public API docs, issue/RFC links); `/no-comments` deletes the rest

## Feature pipeline (agents in `.claude/agents/`)
When asked to "run the pipeline" (or to build a feature/fix "through the pipeline"), run these agents in order, one `docs/specs/<slug>/` per task:

1. **specifier** — proposes a spec and waits for explicit approval; only then writes `spec.md` + `<slug>.feature`. Never skip this gate.
2. **coder** — implements the approved spec and writes tests from the Gherkin scenarios. New translation keys go into both `public/locales` and a `CBD-Locales` branch with the same name; when the pipeline ends, commit that branch too and open its `CBD-Locales` PR next to this repo's PR.
3. **hardener** — mutation-tests coder's code against coder's tests; writes `hardening-report.md`. If mutations survive, send the gaps back to coder before moving on.
4. **cleaner** — lint/format/simplify the spec's files, behavior-preserving only.
5. **no-comments** — read `.claude/skills/no-comments/SKILL.md` and run its steps yourself (it is a user-only slash command, so the Skill tool can't invoke it), unattended, scoped to the spec's files: it spawns the `comment-sicko` agent, deletes every comment not on that agent's keep list, fixes the code it flags `MUST KILL`, and turns "do not remove"-style constraints into a type, check or test. That encoding is pre-approved in the pipeline, so don't stop to ask; report what it couldn't encode. Writes `no-comments-report.md`. If it adds or reshapes logic rather than only deleting comments, re-run hardener on those changes before qa. If the stage fails (a second rejected report), carry on to qa and list the failure among the open hand-offs in the final verdict.
6. **qa** — full lint, build and test sweep; writes `qa-report.md`. A failure goes back to coder.
7. **reviewer** — reviews the diff against the spec and this repo's conventions; writes `review.md`. Must-fix findings go back to coder (then re-run no-comments, qa and reviewer).
8. **Spec cleanup (always, when the pipeline is over)** — once the reviewer's final verdict has been relayed to the user (no must-fix loop left), delete the whole `docs/specs/<slug>/` folder: `spec.md`, the `.feature` file and every report (`hardening-report.md`, `cleanup-report.md`, `no-comments-report.md`, `qa-report.md`, `review.md`). Remove `docs/specs/` too if it is then empty. Spec artifacts are working files for the pipeline only and must never be committed or left in the codebase: a pipeline leaves code and tests behind, never comments or specifications; nothing outside `docs/specs/` (code, tests, comments) may reference them. Run `git status` to confirm none remain before committing or opening the PR.

Stop and tell the user at each hand-off that needs them: spec approval, new dependencies, and the final review verdict (include the `CBD-Locales` PR link when there is one, and remind them to merge it no later than the code). If the feature also needs backend changes, run CBD-be's own pipeline (its `.claude/agents/`) with the same slug, backend first, so the API exists before the frontend uses it.
