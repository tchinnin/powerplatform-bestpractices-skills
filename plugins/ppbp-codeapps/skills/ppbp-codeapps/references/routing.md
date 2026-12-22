# Routing and deep links under the Power Apps host

## Routing

- Data router (`createBrowserRouter` + `RouterProvider`) from the template; routes
  centralised in `app/router.tsx`; one route = one page; paths as typed helpers in
  `shared/lib/routes.ts`.
- Layouts through nested routes + `<Outlet />`; lazy loading per route (`lazy`).
- Preload with `queryClient.ensureQueryData(xxxOptions(...))` in a `loader`; the page
  still reads through its Query hook.
- `<Link>` / `useNavigate` only — never `<a href>` or `window.location` for internal
  navigation.
- **Deep links** enter through the play URL's query parameters
  (`getContext().app.queryParams`), read once at start-up and turned into a navigation
  (see [Deep links](#deep-links--the-play-url-not-the-store)). Never through the iframe URL
  or the URL fragment (`#/route`). Prefer business parameters (`?sampleId={guid}`);
  a generic `?route=` only for internal screens, checked against an allow-list.
- **Every screen is reachable from the UI**, spike and test screens included, so it
  can still be opened when its deep link is broken.
- A `*` 404 route, and an `errorElement` on every layout and page route
  (`RouteError`, [`errors.md`](errors.md)).

## Common issue: routing under the Power Apps host

The host serves the app under a sub-path, so absolute paths work locally and break in
production. Keep the template's basename-normalisation block in `app/router.tsx`
untouched, and never build URLs from `window.location.origin` or `/…` strings outside
the router.

The player also drops the fragment of the play URL: a shared link ending in `#/route`
always opens the default route, and only the query parameters reach the app. A link
handed to a person is always a play URL with query parameters, opened once in the
player after publishing to confirm the screen it lands on.

## Deep links — the play URL, not the store

Only the play URL (`https://apps.powerapps.com/play/e/{environmentId}/app/{appId}?…`)
can be shared. Its query parameters reach the app through
`getContext().app.queryParams`; read them once at start-up and turn them into a
navigation.

**The fragment never reaches the app.** The Power Apps player does not pass the
`#…` part of the play URL to the iframe that hosts the Code App. A link such as
`…/app/{appId}?tenantId={tenantId}#/settings/users` opens the default route, whatever
the fragment says. The same goes for any link built from the iframe URL or from
`window.location`: the person who receives it either lands outside the player or on
the home page.

**Which parameter to use:**

| Screen | Parameter | Example |
|---|---|---|
| A business record or view | One named parameter per entry point, mapped to a route helper | `?sampleId={guid}`, `?projectSlug=alpha` |
| An internal, admin or test screen | A generic `route`, accepted only if it is in an allow-list of known paths | `?route=/admin/diagnostics` |

A generic `route` is never navigated blindly: an unknown value is ignored and the app
stays on its default route.

```ts
// src/app/use-deep-link.ts
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getContext } from "@microsoft/power-apps/app";
import { sampleDetailPath } from "@/shared/lib/routes";

// Internal screens that may be opened through ?route=. Business screens get a named parameter.
const ROUTE_PARAM_ALLOWED: ReadonlySet<string> = new Set(["/admin/diagnostics"]);

let consumed = false;

// Mounted once in app/pages/_layout.tsx.
// Link formats: …/app/{appId}?tenantId={tenantId}&sampleId={guid}
//               …/app/{appId}?tenantId={tenantId}&route=/admin/diagnostics
export function useDeepLink(): void {
  const navigate = useNavigate();

  useEffect(() => {
    if (consumed) return;
    let cancelled = false;
    void getContext().then(({ app }) => {
      if (cancelled || consumed) return;
      consumed = true;
      const { sampleId, route } = app.queryParams;
      if (sampleId) {
        navigate(sampleDetailPath(sampleId), { replace: true });
        return;
      }
      if (route && ROUTE_PARAM_ALLOWED.has(route)) {
        navigate(route, { replace: true });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [navigate]);
}
```

**Sharing a link to a screen** — whether an agent hands it to a person or a person
pastes it in a ticket:

1. Build it as a play URL with query parameters:
   `https://apps.powerapps.com/play/e/{environmentId}/app/{appId}?tenantId={tenantId}&{param}={value}`.
   Never a fragment, never the iframe URL, never `window.location`.
2. Make sure the screen also has a link in the UI (layout, menu or header), spike and
   test screens included. A screen reachable only through its deep link cannot be
   tested when the link is broken.
3. After publishing, open the link once in the player — reload once if the previous
   version is still served — and confirm that the app lands on the right screen before
   handing the link over.

| Wrong | Correct |
|---|---|
| `…/app/{appId}?tenantId={tenantId}#/samples/42` | `…/app/{appId}?tenantId={tenantId}&sampleId=42` |
| The iframe URL copied from the browser's dev tools | The play URL from the maker portal, plus query parameters |
| `navigate(app.queryParams.route)` with no check | `ROUTE_PARAM_ALLOWED.has(route)` first; named parameters for business screens |
| A test page with no link anywhere in the app | A link in the layout, removed with the page |
| Handing the link over right after publishing, untested | Open it once in the player and confirm the landing screen |

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| **Removing the basename block, `window.location` or `/…` URLs.** | Keep the template block; `<Link>` / `useNavigate` with `shared/lib/routes.ts`. |
| **A shared link ending in `#/route`, or built from the iframe URL or `window.location`.** | Play URL with query parameters (`…/app/{appId}?tenantId={tenantId}&sampleId={guid}`), mapped to a route by `useDeepLink`. |
| **`?route=` navigated blindly**, or used for business screens. | Named business parameters; a generic `route` only for internal screens, against an allow-list. |
| **A screen reachable only through a deep link.** | A link to it in the layout, even for spike or test screens. |
