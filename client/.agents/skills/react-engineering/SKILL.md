---
name: react-engineering
description: Production React 19 + JSX practices for Quad's client - components, JSX patterns, state placement, effects, TanStack Router and Query, Zustand, forms, Tailwind 4, realtime (Socket.IO) and audio hooks, accessibility, performance, testing and don'ts. Read before writing or reviewing anything in client/.
---

# React engineering (client/)

Stack: React 19, Vite 8, TanStack Router (file routes, auto code-splitting), TanStack Query v5, Zustand, zod 4, Tailwind CSS 4, socket.io-client. General TypeScript rules live in the root `typescript-engineering` skill; folders and naming live in `quad-architecture`. This skill covers React-specific practice only.

## 1. Components

- **Arrow function components, named exports, typed props object.** No `React.FC`, no default exports.
  ```tsx
  type UpNextCardProps = { course: CourseProgress; onOpen: (itemId: string) => void }

  export const UpNextCard = ({ course, onOpen }: UpNextCardProps) => {
    const left = course.weekItems - course.weekDone
    return (
      <Card>
        <h3 className="text-lg font-semibold">{course.title}</h3>
        <p className="text-sm text-muted">Week {course.currentWeek} · {left} items left</p>
        <ProgressBar value={course.percentDone} />
      </Card>
    )
  }
  ```
- One exported component per file, named like the file (`UpNextCard.tsx`). Small private helpers may live in the same file, above their use.
- Keep components small (aim for < 150 lines). Split when a component fetches **and** lays out **and** handles events.
- **Pages compose, components present.** `pages/` read data (hooks) and pass plain props down. `components/` take props and render; they never call services or `fetch`.
- Prefer **composition over configuration**: pass `children` or slot props instead of growing a component with boolean flags (`showHeader`, `isCompact`, `variant2`…).
- Props: required by default; default values via parameter defaults (`size = 'md'`). Callback props are named `onX`; handlers inside are `handleX`.
- Extend native elements properly: `type ButtonProps = React.ComponentProps<'button'> & { variant?: Variant }`, spread `...rest` onto the element. `ref` is a normal prop in React 19.

## 2. JSX patterns

- Conditionals:
  - `cond && <X />` only when `cond` is a **boolean**. `count && <X />` renders `0`; write `count > 0 && <X />`.
  - Two branches → ternary. More than two, or nested → compute into a variable or an early `return` above the JSX.
- Lists: `items.map((item) => <Row key={item.id} … />)`. Keys are stable ids, never array indexes for lists that change.
- Fragments `<>…</>` instead of wrapper `div`s that exist only for JSX.
- No logic heavier than a property read or a simple expression inside JSX; name it in a `const` first.
- Event handlers: inline arrows are fine; extract when longer than one line.
- Don't spread unknown objects onto DOM elements (`{...props}` from an API) — only `...rest` of known props.
- Text from users is rendered as text (React escapes it). **Never** `dangerouslySetInnerHTML`.

## 3. Where state lives

| Kind of state | Put it in | Example |
| --- | --- | --- |
| Server data | TanStack Query cache | courses, ranks, team, profile |
| Live socket data | Zustand store (or `setQueryData` into the cache) | presence counts, table roster, talking indicator |
| URL-shareable UI | router search params, validated with zod | ranks tab, scope, period |
| App-wide services | React context | auth session, socket instance |
| Local UI | `useState` / `useReducer` | open/closed, hover, draft text |
| Derived values | computed during render | `left = weekItems - weekDone` |

Rules:
- Never copy server data into `useState` or a store "to edit it"; use the query result directly and mutations to change it.
- Never store what you can derive. No `useEffect` that sets state from other state or props.
- Zustand: one small store per concern (`usePresenceStore`, `useTableStore`); read with selectors (`usePresenceStore((s) => s.campusTotal)`), use `useShallow` when selecting several fields.
- Context only for values that change rarely (auth, socket). Fast-changing data in context re-renders every consumer.

## 4. Effects and hooks

- Effects are for **syncing with outside systems** (socket subscriptions, MediaRecorder, timers, `document` listeners). Not for data fetching, not for deriving state, not for reacting to user events (put that in the handler).
- Every effect that subscribes returns a cleanup. Every async effect guards against stale results (AbortController or an `ignore` flag).
- Use `useEffectEvent` for handlers called from an effect that should see fresh props/state without re-subscribing.
- Custom hooks start with `use`, do one thing, and return a small typed object or tuple. Extract a hook when stateful logic repeats or when a component mixes data plumbing with layout.
- Refs (`useRef`) hold mutable values that don't drive rendering (MediaRecorder, timers, latest socket). Don't read or write `ref.current` during render.
- Memoization: don't add `useMemo` / `useCallback` / `memo` by default. Add them only for a measured slow render or when a stable reference is required (effect dependency, memoized child). Remove them if the React Compiler is enabled later.

## 5. Data with TanStack Query and Router

- One **query-key + `queryOptions` factory per module** in `hooks/<module>/`, built on `services/<module>.service.ts`:
  ```ts
  export const coursesQueries = {
    all: () => ['courses'] as const,
    mine: () => queryOptions({ queryKey: [...coursesQueries.all(), 'mine'], queryFn: getMyCourses, staleTime: 60_000 }),
  }
  ```
  Components call `useQuery(coursesQueries.mine())`; route loaders call `queryClient.ensureQueryData(coursesQueries.mine())`. Keys are never hand-typed elsewhere.
- Mutations: `useAction` (`hooks/useAction.ts`) for buttons and forms: it runs the call, shows the toast and refreshes. For instant feedback (ticks, reactions) write the cache in `onMutate`, roll back in `onError`, invalidate in `onSettled`.
- Socket events update the cache with `queryClient.setQueryData` (or the matching store) instead of refetching everything.
- Status: `isPending` for first load, `isFetching` for background refresh, `isError` with `error`. Every async view renders loading (skeleton), empty and error states.
- Routing:
  - Route files are thin: `createFileRoute('/ranks')({ component: RanksPage, validateSearch: ranksSearchSchema, loader })`. Import the page from `pages/` (arrow consts aren't hoisted).
  - Auth guard in `beforeLoad` with `redirect({ to: '/login' })`; role-gated admin routes the same way.
  - `pendingComponent` and `errorComponent` per route; `notFoundComponent` at the root.
  - Navigate with typed `<Link to="/schools/$schoolId" params={{ schoolId }}>` / `useNavigate`; read with `Route.useParams()` / `Route.useSearch()`. No string-built URLs.
- The API's `message` is written for people: failed mutations toast it from `lib/queryClient.ts`, failed pages show it in `RouteError`. Don't repeat it in components. Only `/login` maps codes, because they arrive in its URL.

## 6. Forms

- Simple forms: controlled inputs or React 19 actions (`<form action={…}>`, `useActionState`, `useFormStatus` for the submit button). Validate with the same zod schema the server uses (from `shared/`).
- Show field errors next to fields, a form-level error for server failures, and disable submit while pending.
- Add a form library only when a form gets genuinely complex (dynamic fields, many cross-field rules).

## 7. Styling (Tailwind 4)

- Utilities in JSX. Design tokens (lime accent, neutrals, radii, dark reading-room theme) as CSS variables in `styles.css` under `@theme`; use token classes, not raw hex values.
- Merge classes with one `cn()` helper (`lib/cn.ts`, clsx + tailwind-merge) so callers can override.
- Variants as a typed map, not string building:
  ```ts
  const variants = { primary: 'bg-accent text-black', ghost: 'bg-transparent hover:bg-muted' } satisfies Record<Variant, string>
  ```
  Never build class names dynamically (`bg-${color}-500`): Tailwind can't see them.
- No inline `style` except for truly dynamic values (map hotspot positions, progress width).

## 8. Realtime and media

- The socket lives in `SocketContext`; components never create sockets. Subscribe through one typed hook:
  ```ts
  export const useSocketEvent = <E extends ServerEvent>(event: E, handler: (p: ServerEventPayload<E>) => void) => {
    const socket = useSocket()
    const onEvent = useEffectEvent(handler)
    useEffect(() => {
      socket.on(event, onEvent)
      return () => { socket.off(event, onEvent) }
    }, [socket, event])
  }
  ```
- Throttle high-frequency UI updates (presence counts) so the page re-renders at most a few times per second.
- Push-to-talk (`usePushToTalk`): request the mic once, keep `MediaRecorder` in a ref, stop all tracks on release and unmount, enforce the 60 s cap client-side, handle "permission denied" with a clear message. Space-to-talk must ignore key presses while focus is in an input or textarea, and the mic button must work by click and keyboard.

## 9. Accessibility

- Semantic elements first: `button` for actions, `a`/`Link` for navigation, real `table` for the ranks table, headings in order.
- Every control has an accessible name (visible label, `aria-label` for icon buttons). Images have `alt` (empty for decorative).
- Visible focus styles; everything works with the keyboard; modals trap focus and close on Escape.
- Live updates that matter (XP toast, new notification) use an `aria-live="polite"` region; don't announce every presence tick.
- Respect `prefers-reduced-motion`; check contrast in both the light UI and the dark reading room.

## 10. Performance

- Route-level code splitting is automatic; lazy-load heavy, rarely used parts (audio player, admin CSV import) with `React.lazy`.
- Virtualize long lists (ranks with thousands of rows) with `@tanstack/react-virtual`; otherwise paginate with cursors.
- Images: explicit `width`/`height`, `loading="lazy"` below the fold, modern formats. The campus map is one optimized image with absolutely positioned labels.
- Avoid re-render storms: narrow Zustand selectors, stable keys, no new objects created in render passed to memoized children.
- Measure with React DevTools Profiler before optimizing.

## 11. Testing

- Vitest + React Testing Library + `@testing-library/user-event`, with MSW for the API. Test what the user sees and does (roles, labels, text), not internal state or implementation details.
- Cover: each page's loading/empty/error/success states, optimistic Mark done with rollback, auth redirects, push-to-talk key handling.
- Playwright for end-to-end flows (see the tasks doc: invite sign-in → sit → tick → XP and rank update).

## 12. Don'ts

- ❌ `React.FC`, `forwardRef`, `defaultProps`, `propTypes`, class components, `<Context.Provider>` (render `<Context value>`), `ReactDOM.render`.
- ❌ Fetching in `useEffect`; `fetch` in components; copying query data into state.
- ❌ `useEffect` to derive state or respond to events; effects without cleanup; reading `ref.current` during render.
- ❌ Index keys on dynamic lists; `cond && <X />` with non-boolean `cond`; nested ternaries in JSX.
- ❌ `dangerouslySetInnerHTML`; spreading API objects onto DOM elements.
- ❌ `div` with `onClick` instead of `button`; icon buttons without labels; removing focus outlines.
- ❌ Dynamic Tailwind class strings; raw hex colors; one-off CSS files.
- ❌ `useMemo`/`useCallback` everywhere "just in case"; fast-changing values in context.
- ❌ Hand-typed query keys or URLs; duplicated API error messages across components.
- ❌ Editing `routeTree.gen.ts` by hand.
