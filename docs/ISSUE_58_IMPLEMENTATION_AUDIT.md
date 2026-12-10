# DevFlow issue #58 implementation audit

**Audit date** · December 10, 2026

**Scope** · The local feature working tree, its Git baseline, the upstream issue, and the running frontend. [Upstream issue #58][issue]

Git branch and working-tree observations in this report describe the audit snapshot before publication.

**PR #121 follow-up.** The narrow-viewport focus obstruction and removed-trigger fallback have browser regression tests. The preview now lives at `/browser/feedback.html` on the Vite dev server. The PR leaves `App.jsx` to the shared routing work in #103, #116, and #117, and runs its Node queue tests from the root so those PRs can choose the client test runner. See [the browser tests](../client/browser/feedback.js). Run them from the repository root after `npm install` and `npx playwright install chromium` with `npm run test:browser`. The audit findings below record the pre-fix implementation.

[Git and change inventory](#2-repository-and-git) · [Architecture](#3-architecture-diagrams) · [Components](#4-component-and-function-reference) · [Accessibility findings](#9-accessibility-and-code-quality-findings) · [Test results](#10-testing-and-verification) · [Issue coverage](#11-mapping-against-the-original-github-issue) · [Interview preparation](#13-interview-and-mentor-preparation) · [Evaluation](#14-evidence-based-evaluation)

## 1. Executive summary

**75/100. Ready for a mentor walkthrough. Hold the submission PR until the keyboard focus obstruction is fixed and covered by a browser regression test.** The implementation delivers an application-wide toast provider and a reusable, callback-driven confirmation dialog. The user-facing integration is a reachable preview that changes local sample state. The five browser scenarios, three checked-in unit tests, and production build passed. A separate narrow-viewport diagnostic reproduced an accessibility defect that the automated scans missed. [App routing][app-routes] · [Provider][toast-provider] · [Dialog][dialog-api] · [Verification](#10-testing-and-verification) · [Focus obstruction](#a1-high--toast-stack-can-hide-a-keyboard-focused-control)

There are **three modified and six new implementation files**, all in the local working tree. Local `main`, local feature HEAD, and the two fork refs inspected point to `02a24fbdd1a742e11b7b7db4249f733d47f43b8b`. Reviewers opening the remote branch therefore see the base commit. Evidence was gathered without changing implementation files, installing dependencies, committing, or pushing. This report is the sole repository file created by the audit. Screenshots, the browser runner, and verification build output are in the adjacent audit evidence directory. [Git evidence](#2-repository-and-git) · [Screenshot inventory](#8-uiux-and-screenshots)

**Status vocabulary.** IMPLEMENTED means the capability is present within the stated scope. PARTIALLY IMPLEMENTED means coverage has a known gap. NOT IMPLEMENTED means the mechanism is absent. UNVERIFIED means the audit could not validate the claim or external artifact. NOT APPLICABLE means the requirement has no trigger in the implemented workflow. The verification column distinguishes source inspection, unit tests, browser checks, and assistive-technology observations.

## 2. Repository and Git

| Item | Observed evidence |
| --- | --- |
| Current branch | `feature/issue-58-toast-confirmation`, tracking `origin/feature/issue-58-toast-confirmation`. |
| Base branch and merge-base | `main` and `git merge-base main HEAD` both resolve to `02a24fbdd1a742e11b7b7db4249f733d47f43b8b`. |
| Fork | `origin` is `Gulammustafa03/DevFlow-Collaborative-Project-Management-Platform`. A read-only `git ls-remote` returned the same SHA for both fork branches. |
| Working tree before the audit | Three modified tracked files and six untracked implementation files. The index held zero changes. There were zero deletions. |
| What the diffs show | `git diff --name-status main` lists the three tracked changes. `git ls-files --others --exclude-standard` supplies the six additions. The commit-only comparison contains zero issue #58 commits. The report did not exist at the start. |
| Relevant history | `02a24fb` simplified the client build. `fb6a333` and `e5a69ac` added issue templates, `0b73969` added the PR template, `8967739` added the implementation plan, `5b16069` added architecture notes, and `62a7052` added the contribution workflow. These commits precede the local issue work. |

Commands used for the snapshot include `git status --porcelain=v1 --untracked-files=all`, `git branch -vv`, `git merge-base main HEAD`, `git rev-parse main HEAD origin/main origin/feature/issue-58-toast-confirmation`, `git log --oneline --decorate -16`, `git diff --name-status main`, `git diff --cached --name-only`, `git ls-files --deleted`, `git ls-files --others --exclude-standard`, and `git ls-remote --heads origin refs/heads/main refs/heads/feature/issue-58-toast-confirmation`.

| File path | Change type | Purpose | Related requirement |
| --- | --- | --- | --- |
| [client/package.json:6][client-scripts] | Modified | Adds the client `node --test` script to workspace test discovery. Dependencies remain at the baseline manifest declarations. | Automated tests |
| [client/src/App.jsx:14][app-footer] | Modified | Adds the footer link and dedicated `/feedback` route. Existing landing page and catch-all remain. | Discoverable workflow |
| [client/src/main.jsx:5][app-root] | Modified | Imports feedback CSS and mounts the toast provider above the router. | Global toast access and shared styles |
| [client/src/pages/FeedbackPreview.jsx:6][preview-state] | New, untracked at audit start | Drives sample actions, both toast variants, and the confirmation flow. | Preview, integration, responsive workflow |
| [client/src/ui/feedback/ConfirmDialog.jsx:3][dialog-api] | New, untracked | Controlled native modal with caller labels, focus and callbacks. | Destructive confirmation |
| [client/src/ui/feedback/ToastProvider.jsx:7][toast-hook] | New, untracked | Context, hook, item lifetime, viewport, focus and live regions. | Reusable success and error notifications |
| [client/src/ui/feedback/feedback.css:1][feedback-tokens] | New, untracked | Tokens, focus treatment, responsive styles and motion for feedback UI and its preview. | Accessible, visually consistent components |
| [client/src/ui/feedback/toastQueue.js:1][queue-add] | New, untracked | Pure normalization, deduplication, removal and FIFO selection. | Stacking and duplicate prevention |
| [client/test/toastQueue.test.js:5][queue-tests] | New, untracked | Three queue-level tests with Node's standard test runner. | Component behavior where practical |

### Existing architecture and stack

DevFlow is an npm monorepo with `client` and `server` workspaces. The client is a JavaScript/JSX React SPA using Vite, its React plugin and React Router. The base CSS is a single global dark landing-page stylesheet. The server uses Express and Prisma with a PostgreSQL 16 Alpine service in Compose. Its inspected entry routes expose the welcome response and health check. The feedback flow never calls either route or the database. The architecture document describes a broader application direction that extends beyond the implemented routes. [Root manifest][root-scripts] · [Client manifest][client-scripts] · [Vite configuration][vite] · [Baseline CSS][base-css] · [Server manifest][server-scripts] · [API routes][server-routes] · [Compose][compose] · [Architecture notes][architecture]

Observed installed versions were React and React DOM **18.3.1**, React Router DOM **6.30.6**, Vite **6.4.6**, the React Vite plugin **4.7.0**, Express **4.22.3**, and Prisma and Prisma Client **6.19.3**, on Node **26.3.1** and npm **11.16.0**. The manifest lists TypeScript and React type packages as development dependencies. The audited frontend has no project TypeScript configuration, component framework, state library, or animation package. No tracked npm lockfile was present. Installed versions are evidence for this checkout. [Client dependency declarations][client-deps] · [Server dependencies][server-deps] · [Environment check](#10-testing-and-verification)

Relevant source tree at audit completion

~~~
.
├── .github/
│   ├── ISSUE_TEMPLATE/
│   └── PULL_REQUEST_TEMPLATE.md
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── styles.css
│   │   ├── pages/FeedbackPreview.jsx
│   │   └── ui/feedback/
│   │       ├── ConfirmDialog.jsx
│   │       ├── ToastProvider.jsx
│   │       ├── feedback.css
│   │       └── toastQueue.js
│   └── test/toastQueue.test.js
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── prisma/schema.prisma
│   └── src/
│       ├── app.js
│       ├── server.js
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       └── routes/
├── docs/ISSUE_58_IMPLEMENTATION_AUDIT.md
├── ARCHITECTURE.md
├── CONTRIBUTING.md
├── IMPLEMENTATION_PLAN.md
├── README.md
├── docker-compose.yml
└── package.json
~~~

## 3. Architecture diagrams

The eight diagrams describe the audited source. Proposed changes appear separately in the findings. [Root][app-root] · [Routes][app-routes] · [Preview][preview-state] · [Provider][toast-provider] · [Dialog][dialog-api]

### 3.1 High-level system

~~~mermaid
flowchart LR
    Browser["Browser"] --> Client["Vite-served React SPA"]
    Client --> Feedback["Feedback components and local state"]
    Server["Separate Express process"] --> Health["Welcome and health routes"]
    Server --> Config["Prisma client and PostgreSQL configuration"]
    Config --> Database["Local PostgreSQL service"]
~~~

The project starts both workspaces, while the preview exercises the client alone. The architecture document's wider service flow is a project design direction. [Workspace commands][root-scripts] · [API bootstrap][server-entry] · [Preview handlers][preview-state]

### 3.2 React component hierarchy

~~~mermaid
flowchart TD
    Root["React root / StrictMode"] --> Provider["ToastProvider"]
    Provider --> Router["BrowserRouter"]
    Router --> App["App / Routes"]
    App --> Home["Home and fallback"]
    App --> Preview["FeedbackPreview"]
    Preview --> Dialog["ConfirmDialog"]
    Provider --> Live["Mounted status and alert regions"]
    Provider --> Viewport["Notification list when visible items exist"]
    Viewport --> Item["Toast per visible ID"]
~~~

[Mount order][app-root] · [Route declarations][app-routes] · [Provider children and regions][toast-live] · [Dialog instance][preview-dialog]

### 3.3 State ownership

~~~mermaid
flowchart LR
    Caller["Preview event handler"] --> Hook["useToast returns notify"]
    Hook --> Update["Functional queue update"]
    Counter["Provider nextId ref"] --> Update
    Update --> Queue["Provider queue state"]
    Queue --> Visible["First three items"]
    Visible --> CardState["Item hover / focus / closing state"]
    CardState --> Remove["Provider removes ID"]
    Remove --> Queue
    PrevFocus["Provider viewport / previous-focus refs"] --> Remove
    Caller --> PreviewState["Preview confirmOpen and hasSample"]
    PreviewState --> OpenProp["ConfirmDialog open prop"]
~~~

[Provider state and refs][toast-provider] · [Toast state][toast-item] · [Queue selection][queue-visible] · [Local preview state][preview-state]

### 3.4 Notification lifecycle

~~~mermaid
flowchart TD
    A["notify allocates ID"] --> B["Trim title and message"]
    B --> C{"Blank or matching existing variant, title and message?"}
    C -->|Yes| D["Keep current queue"]
    C -->|No| E["Append to queue"]
    E --> F{"Among first three?"}
    F -->|No| G["Wait for a visible item to leave"]
    G --> F
    F -->|Yes| H["Mount item and populate relevant live region"]
    H --> I["Success starts a timer. Error waits for dismissal."]
    I --> J["Expiry or dismiss button sets closing"]
    J --> K["Wait for item animations to settle"]
    K --> L["Restore focus if needed and filter ID"]
~~~

[Enqueue and selection][queue-add] · [Timer][toast-timer] · [Exit effect][toast-exit] · [Focus and removal][toast-remove]

### 3.5 Confirmation lifecycle

~~~mermaid
flowchart TD
    A["Caller sets open true"] --> B["showModal and focus Cancel"]
    B --> C{"User action"}
    C -->|Cancel or Escape| D["onCancel updates caller state"]
    C -->|Confirm| E["onConfirm calls removeSample in the preview"]
    C -->|Tab or Shift+Tab at boundary| B1["Wrap focus between buttons"]
    B1 --> C
    D --> F["open false: layout-effect cleanup"]
    E --> F
    F --> G["Close dialog and attempt to restore trigger focus"]
~~~

[Layout effect][dialog-focus] · [Keyboard and event handlers][dialog-tab] · [Preview callbacks][preview-dialog]

### 3.6 Destructive-action sequence

~~~mermaid
sequenceDiagram
    actor User
    participant Preview as FeedbackPreview
    participant Modal as ConfirmDialog
    participant Toasts as ToastProvider
    User->>Preview: Activate Remove sample project
    Preview->>Modal: Pass open=true
    Modal-->>User: Display modal and focus Cancel
    alt Confirm
        User->>Modal: Activate Remove project
        Modal->>Preview: Call removeSample
        Preview->>Preview: Set hasSample=false and confirmOpen=false
        Preview->>Toasts: notify Sample removed
        Modal-->>User: Close and restore focus to the updated button
        Toasts-->>User: Render notification and update status region when visible
    else Cancel or Escape
        User->>Modal: Cancel action
        Modal->>Preview: Call onCancel
        Preview->>Modal: Pass open=false
        Modal-->>User: Close and restore focus to the trigger
    end
~~~

[Trigger and prop wiring][preview-remove-trigger] · [Mutation and feedback][preview-remove] · [Dialog callback bindings][dialog-events]

### 3.7 Component dependencies

~~~mermaid
flowchart LR
    Entry["main.jsx"] --> CSS["Existing styles and feedback.css"]
    Entry --> Provider["ToastProvider.jsx"]
    Entry --> App["App.jsx"]
    App --> Preview["FeedbackPreview.jsx"]
    Preview --> Provider
    Preview --> Dialog["ConfirmDialog.jsx"]
    Provider --> Queue["toastQueue.js"]
    Provider --> Animation["Browser timers and Web Animations APIs"]
    Dialog --> Native["HTMLDialogElement and native focus"]
    Tests["toastQueue.test.js"] --> Queue
~~~

[Imports][app-root] · [Preview imports][preview-state] · [Provider imports][toast-hook] · [Effects][toast-timer] · [Dialog effect][dialog-focus] · [Test imports][queue-tests]

### 3.8 Application integration

~~~mermaid
flowchart LR
    Home["Landing page"] -->|Footer link| Preview["Feedback preview route"]
    Preview -->|Two sample status buttons| Notify["Root notification provider"]
    Preview -->|Remove sample| Dialog["Local controlled modal"]
    Dialog -->|Confirm| Sample["Local sample state changes"]
    Dialog -->|Cancel or Escape| Preview
    Sample -->|Remove or restore result| Notify
    Preview -->|Brand link| Home
~~~

[Home link][app-footer] · [Preview navigation and controls][preview-toast-actions] · [Sample state][preview-remove]

## 4. Component and function reference

| Unit and location | Inputs and return | Implementation, state and use |
| --- | --- | --- |
| [`Home`, App.jsx:4][app-home] and [`App`, App.jsx:21][app-routes] | Take no props. Return JSX for the landing page and route switch. | The landing component adds one React Router link. `App` registers `/`, `/feedback` and the home catch-all. Routing state comes from the existing `BrowserRouter`. |
| [React root, main.jsx:9][app-root] | Entry point reads DOM node `#root` and mounts the tree with `createRoot(...).render(...)`. | StrictMode wraps `ToastProvider`, then the router and app. The two stylesheets enter the bundle here. The provider survives client route changes. |
| [`FeedbackPreview`, FeedbackPreview.jsx:6][preview-state] | Takes no props and returns the preview JSX. | Uses React `useState`, Router `Link`, `useToast` and one `ConfirmDialog`. `confirmOpen` controls the modal, and `hasSample` switches the card copy and button operation. |
| [`removeSample`, FeedbackPreview.jsx:11][preview-remove] and [`restoreSample`, FeedbackPreview.jsx:20][preview-restore] | Event callbacks take no explicit arguments and return `undefined`. | Remove marks the sample absent, closes the dialog and dispatches default-success feedback. Restore marks it present and dispatches a different success. Neither handler performs I/O. |
| [`ToastContext` and `useToast`, ToastProvider.jsx:4][toast-hook] | The hook takes no arguments and returns the stable `notify(options)` callback. | Reads React context. It throws a clear error when the provider is absent. `FeedbackPreview` is the only hook consumer found. |
| [`ToastProvider`, ToastProvider.jsx:80][toast-provider] | Takes `children` and returns a context provider, its children and the feedback DOM. | Holds `queue` in `useState`. Refs keep a per-instance sequence, the list element, and the prior external focus target. Derives visible items with `visibleToasts`. The list is conditional, and live regions are present throughout the provider lifetime. |
| [`notify`, ToastProvider.jsx:87][toast-notify] | Options are `message` (required string), `title` (optional string), and `variant` (consumer convention `success` or `error`). Returns `undefined`. | Uses `nextId.current++` before the functional update. Its own `id` overrides any caller field. An ignored duplicate can consume an ID. No duration or dismiss handle is returned. |
| [`handleRemove`, ToastProvider.jsx:92][toast-remove] | Takes a toast ID and its rendered DOM element. Returns `undefined`. | Checks whether focus is in the departing item. Focuses the first non-closing dismiss button or remembered prior target if connected, then filters the queue using a functional update. |
| [`Toast`, ToastProvider.jsx:13][toast-item] | Private view takes `toast` and `onRemove` and returns a keyed list-item subtree when called by the provider. | Local hover, focus and closing flags. DOM and remaining-time refs. Effects handle timers and animation settlement. Native button label includes the title or message. |
| [`enqueueToast`, toastQueue.js:3][queue-add] | Takes queue and candidate data. Returns the original array or a newly appended array. | Defaults variant to success and title to empty, trims title and message, skips blanks, then compares exact case-sensitive variant/title/message across all entries. |
| [`removeToast`, toastQueue.js:15][queue-remove] and [`visibleToasts`, toastQueue.js:19][queue-visible] | Take queue plus ID for removal, or queue alone for selection. Return new arrays. | `filter` drops matching IDs and `slice(0, 3)` preserves FIFO display. No DOM or React dependencies. |
| [`ConfirmDialog`, ConfirmDialog.jsx:3][dialog-api] | Takes `open`, `title`, optional `description`, `confirmLabel` and `cancelLabel` with defaults, `onConfirm`, and `onCancel`. Returns native-dialog JSX. | React IDs bind the accessible name and description. Refs point to the dialog and two buttons. A layout effect synchronizes native modality and attempts restoration. Application state and business callbacks belong to the caller. |
| [`wrapTab`, ConfirmDialog.jsx:32][dialog-tab] | Takes a keyboard event and returns `undefined`. | On Tab from confirm or Shift+Tab from cancel, prevents the default and focuses the other boundary action. Other keys and intermediate transitions follow browser behavior. |
| [`feedback.css`, feedback.css:1][feedback-tokens] | Imported globally from the root. CSS consumes context through class names, state through data attributes and `[open]`, and theme through inherited custom properties. | Defines tokens, component, viewport and preview styles, an off-screen live-region utility, keyframes, dialog transitions and reduced-motion overrides. |
| [`toastQueue.test.js`, line 5][queue-tests] | Node's test runner calls three tests. Assertions exercise array outcomes. | Imports only queue helpers. The tests cover normalization and duplicates, distinguishing variants/titles, and FIFO promotion. DOM interactions are exercised separately by the audit runner. |

## 5. Toast implementation

| Capability | Status | Evidence |
| --- | --- | --- |
| Success notifications | IMPLEMENTED | Default `success` variant, success icon and status region. The preview's Show success action and both completed sample actions dispatch it. Browser observed it. [Queue defaults][queue-add] · [Toast glyph][toast-markup] · [Live regions][toast-live] · [Preview][preview-toast-actions] |
| Error notifications | IMPLEMENTED | Explicit `error` variant, error accent, assertive alert region and no expiration timer. Browser observed persistence. [Timer][toast-timer] · [Error styles][toast-css-variants] · [Regions][toast-live] |
| Warning and informational notifications | NOT IMPLEMENTED | Rendering has two treatments, live regions filter specifically for success/error, and the timer only recognizes success. Unexpected variant strings have no defined separate treatment or live region. [Toast markup][toast-markup] · [Live regions][toast-live] |
| Global provider and custom hook | IMPLEMENTED | One root provider exposes `notify` through `useToast`. Browser verified notifications remained active after navigating home and cleared on reload. [Root][app-root] · [Hook][toast-hook] |
| Automatic dismissal | IMPLEMENTED | Visible success cards get about 6 seconds of active time. Hover or focus pauses the remaining budget. Persistent errors require dismissal. Browser clock exercised both. [Timer and cleanup][toast-timer] · [Pointer and focus handlers][toast-events] |
| Manual dismissal | IMPLEMENTED | Named native button sets closing state. Browser exercised removal and focus transfer. [Dismiss control][toast-dismiss] · [Exit effect][toast-exit] · [Focus removal][toast-remove] |
| Stacking | IMPLEMENTED | Up to three simultaneous items in a grid. Browser tested 2 and 3 items. [Visibility cap][queue-visible] · [Viewport styles][toast-css-viewport] |
| Duplicate prevention | IMPLEMENTED | Trimmed variant/title/message comparison across visible and waiting items. Unit and browser coverage. [Queue comparison][queue-add] · [Unit tests][queue-tests] |
| FIFO overflow queue | IMPLEMENTED | Tail append, visible head slice, promotion after removal. Verified in Node and Chromium. Three persistent errors can stall promotion until the user dismisses one. [Queue][queue-add] · [Removal][queue-remove] |
| Configurable duration | NOT IMPLEMENTED | A fixed constant and hard-coded success condition define timeout behavior. [Constant][toast-hook] · [Timer][toast-timer] |
| Timer cleanup | IMPLEMENTED | Cleanup clears the timeout and subtracts elapsed time on effect changes or unmount. No registration of document-level listeners. The audit clock verifies restart/pause behavior. Teardown internals were reviewed in source. [Timer][toast-timer] |
| Entry and exit motion | IMPLEMENTED | CSS fades/translates the item. The closing effect waits for browser animations to settle, then removes. Normal-motion dismissal and reduced-motion removal were observed. [CSS animation][toast-css-card] · [Exit effect][toast-exit] |
| Responsive positioning | PARTIALLY IMPLEMENTED | Fixed bottom-inline-end viewport sizes to the screen and supports scrolling. At 320×568, a full stack can hide an underlying focused control. [CSS viewport][toast-css-viewport] · [Audit finding](#a1-high--toast-stack-can-hide-a-keyboard-focused-control) |
| Dark mode | IMPLEMENTED | The existing dark root is the default. Explicit light tokens are supported on an ancestor. OS theme alone leaves the root dark. Both were inspected in Chromium. [Tokens][feedback-tokens] |
| Screen-reader announcement mechanism | IMPLEMENTED | Mounted status and alert regions receive visible entries with keyed additions. DOM text was verified. Spoken output is UNVERIFIED. [Live regions][toast-live] |
| Reduced motion | IMPLEMENTED | Media query disables toast animations and feedback transitions. Chromium emulation verified computed values. [Reduced-motion rules][css-reduced] |

### Sequence and actual source excerpts

An event calls the context callback. The ID increments before React evaluates the functional update, so IDs identify retained items without needing to be consecutive. The updater handles multiple notifications arriving before a render and deduplicates pending candidates against the latest state. Visible items render by ID, and waiting items have neither mounted cards nor timers. [Notify][toast-notify] · [Queue][queue-add] · [Keyed rendering][toast-list]

~~~jsx
const notify = useCallback((options) => {
  const id = nextId.current++;
  setQueue((current) => enqueueToast(current, { ...options, id }));
}, []);
~~~

[ToastProvider.jsx:87][toast-notify]

~~~js
const duplicate = queue.some((queued) => (
  queued.variant === toast.variant &&
  queued.title === toast.title &&
  queued.message === toast.message
));
return duplicate ? queue : [...queue, toast];
~~~

[toastQueue.js:7][queue-match]

Once a success card mounts, its effect schedules the remaining time. A hover/focus transition clears the old timeout and subtracts elapsed time using `performance.now()`. Pointer entry from touch alone does not start a hover pause. Clicking dismiss or exhausting the timer sets `closing`, changes CSS animation and leaves the item in the queue until settled. The animation promises are guarded with an effect-local flag on cleanup. Once removed, the next waiting card can mount and take its own timer. [Timer][toast-timer] · [Input handlers][toast-events] · [Exit effect][toast-exit] · [Queue selection][queue-visible]

~~~jsx
const started = performance.now();
const timer = window.setTimeout(() => setClosing(true), remainingTime.current);
return () => {
  window.clearTimeout(timer);
  remainingTime.current = Math.max(0, remainingTime.current - (performance.now() - started));
};
~~~

[ToastProvider.jsx:25][toast-cleanup]

## 6. Confirmation implementation

| Capability | Status | Evidence |
| --- | --- | --- |
| Global provider and custom confirmation hook | NOT IMPLEMENTED | The implementation exports a reusable component. The only instance is rendered under `FeedbackPreview` with local Boolean state. [Component][dialog-api] · [Usage][preview-dialog] |
| Reusable component and dynamic title/description | IMPLEMENTED | Controlled props and `useId` associations. The description is optional. Browser verified accessible name and description. [Props][dialog-api] · [Markup][dialog-labels] |
| Configurable confirm and cancel labels | IMPLEMENTED | Defaults are `Confirm` and `Cancel`. The preview changes confirm to `Remove project`. [Defaults][dialog-api] · [Preview props][preview-dialog] |
| Destructive styling | IMPLEMENTED | Dedicated danger button and warning glyph. The fixed danger appearance applies to this component's confirm action. [Button][dialog-events] · [CSS][css-danger] |
| Callback confirmation | IMPLEMENTED | Confirm and Cancel buttons invoke the corresponding props. Native cancel delegates to `onCancel`. [Event bindings][dialog-events] · [Escape handling][dialog-labels] |
| Promise-based confirmation | NOT IMPLEMENTED | Component has no promise API or deferred-resolution state. The caller's click callback is invoked directly. [Callback contract][dialog-api] · [Confirm button][dialog-events] |
| Loading and error handling | NOT IMPLEMENTED in the shared component | No pending/disabled controls, error surface or rejection handling. NOT APPLICABLE to the synchronous preview mutation itself. [Props][dialog-api] · [Bindings][dialog-events] · [Preview mutation][preview-remove] |
| Escape, keyboard navigation and focus trap | IMPLEMENTED | Native cancel event with callback and boundary wrapping in both directions. Chromium exercised Tab, Shift+Tab, Escape, and button cancellation. [Keyboard handler][dialog-tab] · [Cancel event][dialog-labels] |
| Initial focus | IMPLEMENTED | After `showModal()`, the effect focuses Cancel, the safer option. Verified in browser. [Layout effect][dialog-focus] |
| Focus restoration | PARTIALLY IMPLEMENTED | Retained enabled trigger regains focus in the demo. A disabled-trigger diagnostic ended on `BODY`. The code has no fallback for an unavailable trigger. [Cleanup][dialog-restore] |
| Background interaction prevention | IMPLEMENTED | Native modal top layer, Chromium modal accessibility state, and no underlying action on backdrop click. [Native open][dialog-focus] · [Backdrop][css-dialog] |
| Background scroll locking | NOT IMPLEMENTED | The dialog can scroll internally, and the implementation has no document scroll lock. A long-page fixture scrolled 450 CSS px behind an open modal in Chromium. [Lifecycle][dialog-focus] · [Sizing][css-dialog] |
| Concurrent confirmations and in-flight guarding | NOT IMPLEMENTED | The demo controls a single boolean and renders one dialog. No queue, coalescing, pending guard or callback serialization exists for multiple callers. [Preview state][preview-state] · [Dialog events][dialog-events] |
| Responsive dialog | IMPLEMENTED | Width capped at 28 rem and at viewport width minus 2 rem, dynamic viewport height cap, internal overflow and wrapping action row. Browser verified 390 px. [CSS dialog][css-dialog] · [Action row][css-dialog-actions] |

**Actual transaction.** The Remove sample project button sets `confirmOpen` to true. The layout effect saves the active element and opens the native dialog. The destructive local change lives in `removeSample`, bound to `onConfirm`. Cancel, Escape, opening the dialog, and clicking its backdrop never invoke that callback in the tested preview. Confirm sets `hasSample=false`, closes via the controlled state, and queues success. Restore later changes the same local state without requiring confirmation. [Preview trigger][preview-remove-trigger] · [Removal and restore][preview-remove] · [Dialog bindings][dialog-events]

**Repeated actions and cleanup.** The current action is synchronous, and React closes the single modal as the local state updates. The component does not guarantee once-only execution for asynchronous consumers, because it exposes an enabled confirm button and passes `onConfirm` directly. A caller-supplied promise is outside the component's control. On closure or unmount the layout-effect cleanup closes the native element and attempts to focus the captured trigger. It has no promise to settle or abort. This review verified ordinary dismissal and an unavailable-trigger fixture, while initially open and route-unmount edge cases were source-reviewed. [Effect][dialog-focus] · [Callbacks][dialog-events] · [Preview mutation][preview-remove]

## 7. Integration coverage

A repository search for `useToast`, `ToastProvider`, `ConfirmDialog`, `enqueueToast`, browser `alert()` and `confirm()` calls, and client `fetch`/Axios found one toast consumer and one dialog instance. The provider is available across routes and actively preserves notifications on SPA navigation. The development server exposes the preview as an ordinary route, while its actions are a self-contained demonstration. The Express health and welcome routes have no connection to this workflow. [Root mount][app-root] · [Routes][app-routes] · [Preview imports and state][preview-state] · [All preview callbacks][preview-toast-actions] · [API routes][server-routes]

| Page or feature | Trigger and function | Backend | Success/result | Error | Cancellation | Loading |
| --- | --- | --- | --- | --- | --- | --- |
| App root | Root mount creates `ToastProvider`. [main.jsx:9][app-root] | None | Shared context and outlets start. Remain through client routing. | Hook throws if used outside provider. [ToastProvider.jsx:7][toast-hook] | Individual cards support dismiss. | None |
| Landing page | Footer **UI feedback preview** link routes to `/feedback`. [App.jsx:14][app-footer] | None | Preview renders. | None in route handler | Ordinary navigation | None |
| Feedback preview | **Show success** invokes `notify` with the default variant. [FeedbackPreview.jsx:47][preview-toast-actions] | None | Synthetic saved message and status-region update when visible. | None in this handler | Dismiss or success timeout | None |
| Feedback preview | **Show error** invokes `notify` with explicit `error`. [FeedbackPreview.jsx:57][preview-error-action] | None | Persistent alert card is displayed. | Simulated save failure text | Dismiss | None |
| Feedback preview | **Remove sample project**, then **Remove project** invokes `removeSample` through `onConfirm`. [FeedbackPreview.jsx:75][preview-remove-trigger] · [FeedbackPreview.jsx:11][preview-remove] | None | Local state changes, modal closes, and a success enters the queue. | None in this synchronous demo | **Cancel** or Escape closes without mutating the sample. [FeedbackPreview.jsx:89][preview-cancel] | None |
| Feedback preview | Open dialog and click backdrop. [ConfirmDialog.jsx:18][dialog-focus] | None | Dialog stays open in Chromium. | None | Explicit Cancel or Escape remains available. | None |
| Feedback preview | **Restore sample project** invokes `restoreSample`. [FeedbackPreview.jsx:20][preview-restore] | None | Local sample is restored and success enters the queue. | None | No confirmation for this reversible action | None |
| Notification viewport | Activate named dismiss button or let success expire. [ToastProvider.jsx:22][toast-timer] · [ToastProvider.jsx:68][toast-dismiss] | None | Closing animation completes, focus is moved when appropriate, next waiting item can mount. | Error cards remain available until explicitly dismissed. | No undo for a dismissed card | None |

No remaining browser alert/confirm call or second toast implementation was found in the inspected client and server sources. The notice `role="alert"` is an accessibility semantic in the provider. No project/task screen or save/delete API was part of the observed frontend integration. [Provider live roles][toast-live] · [Route inventory][app-routes] · [API route inventory][server-routes]

## 8. UI/UX and screenshots

| Design property | Actual implementation and observation |
| --- | --- |
| Palette and tokens | The preview reuses the landing shell, logo and navigation styles. Feedback uses a navy `#141f33` surface, `#f1f5f9` primary text, `#b8c6dc` secondary text and the existing `#8bafff` accent. Semantic green and pink badges and a stronger red confirm background distinguish outcomes. The matches in blue, navy and inherited typography support visual consistency. Baseline landing rules still use their own literal palette, so this is a feedback-scoped token set. [Landing CSS][base-css] · [Token declarations][feedback-tokens] · [Preview shell][preview-layout] |
| Typography | Inherits the baseline Inter/system stack. Preview heading is clamped from 2 to 3.5 rem. Toast text and buttons use compact 0.875 rem text, with heavier headings/titles. The modal title is 1.3 rem. [Baseline][base-css] · [Button type][css-buttons] · [Toast text][css-toast-text] · [Dialog type][css-dialog-title] · [Preview heading][css-preview] |
| Spacing and shape | Tokens define 0.75 rem gaps, 1 rem section padding, 0.875 rem surface radius and a blue focus outline. Buttons use a 0.55 rem radius. Shared rounded panels, restrained borders and dark scrim match the landing's rounded cards. [Tokens][feedback-tokens] · [Buttons][css-buttons] · [Panels][css-preview] |
| Shadows and icons | Shared shadow is 0 12 px 32 px with dark/light opacity variants. Inline glyphs are checkmark, exclamation and multiplication sign, with decorative glyphs hidden from AT. [Tokens][feedback-tokens] · [Toast markup][toast-markup] · [Dialog icon][dialog-events] |
| Motion | Toast fades and shifts vertically. Native dialog uses opacity/transform, a backdrop transition and discrete display/overlay transitions, with `@starting-style` for entry. Motion token is 180 ms. Older-engine fidelity remains unverified. Reduced motion overrides the animation and transition properties. [Toast CSS][toast-css-card] · [Modal CSS][css-dialog] · [Reduced motion][css-reduced] |
| Positioning and reflow | Toast stack is fixed at the bottom inline end with safe-area offsets and width up to 25 rem. Cards retain pointer events. Dialog centers in the native top layer and scrolls internally when needed. Preview cards auto-fit into a grid, and dialog and preview actions wrap. Desktop showed two columns. The 390 px capture showed one and a fitted modal. At 320×568 the toast viewport overlays interactive page content. [Viewport][toast-css-viewport] · [Modal][css-dialog] · [Preview grid][css-preview-grid] · [Overlay capture](../../issue-58-audit-evidence/probe-toast-overlap.png) |
| Theme compatibility | Dark tokens are the default even under an emulated light OS preference. `data-theme="light"` selects light feedback tokens. The browser light fixture also supplied a light body background, because the existing app supplies a dark body and has no theme selector or automatic theme synchronization. This fixture checks component styling, not a shipped full-page light mode. [Base CSS][base-css] · [Light variables][css-light] · [Light-token fixture](../../issue-58-audit-evidence/light-token-fixture.png) |

All captures came from the live local Vite application. The evidence directory is adjacent to the repository, so its links work in the shared workspace. GitHub reviewers would need the selected images attached to the PR.

| Requested view | Capture |
| --- | --- |
| Success toast | [Success at 1280×800](../../issue-58-audit-evidence/success-toast.png) |
| Error toast | [Persistent error at 1280×800](../../issue-58-audit-evidence/error-toast.png) |
| Multiple notifications | [Stacked success and error](../../issue-58-audit-evidence/stacked-toasts.png) |
| Confirmation dialog | [Desktop confirmation with keyboard focus](../../issue-58-audit-evidence/confirmation-dialog.png) |
| Mobile layout | [Preview at 390×844](../../issue-58-audit-evidence/mobile-layout.png) · [Mobile confirmation](../../issue-58-audit-evidence/mobile-confirmation.png) |
| Desktop layout | [Preview at 1280×800](../../issue-58-audit-evidence/desktop.png) |
| Dark mode | [Default dark under an emulated light OS](../../issue-58-audit-evidence/dark-default-light-os.png) |
| Defect evidence | [Focused-control overlap at 320×568](../../issue-58-audit-evidence/probe-toast-overlap.png) |

## 9. Accessibility and code-quality findings

WCAG 2.2 AA and the WAI-ARIA modal pattern inform this assessment. Browser verification used Chromium DOM, interaction and accessibility-tree inspection, and axe fixtures. Spoken announcements, real assistive-technology behavior, and cross-engine conformance remain unverified. [WCAG 2.2][wcag] · [Modal dialog pattern][apg] · [Browser runner](../../issue-58-audit-evidence/run-browser-audit.mjs)

| Requirement | Status | Evidence and verification | Accessibility concern | Recommended fix |
| --- | --- | --- | --- | --- |
| Native roles and modality, 4.1.2 | IMPLEMENTED | Native `dialog` + `showModal()`. Source has no literal `aria-modal` attribute. Chromium accessibility tree reported role `dialog` and modal `true`. The DOM matched `:modal`. [Opening][dialog-focus] · [Markup][dialog-labels] | Other engine/AT mappings are unverified. | Keep native modality and verify with NVDA/Firefox and VoiceOver/Safari. |
| `aria-labelledby` and `aria-describedby`, 4.1.2 | IMPLEMENTED | `useId` supplies references to the rendered visible heading and optional description. Chromium accessibility tree matched both strings. [IDs][dialog-api] · [References][dialog-labels] | Current plain text fits the description pattern. Complex future content could require a different focus or description strategy. | Revisit when the API accepts structured content. [APG][apg] |
| Live announcement semantics, 4.1.3 | IMPLEMENTED in source and DOM | Always-mounted `status` and `alert` carry implicit polite and assertive priority, with `aria-atomic="false"` and additions. Browser DOM verified text, no literal `aria-live` is required for these roles. [Live regions][toast-live] · [Visually hidden CSS][css-sr] | Actual speech, multiple simultaneous additions and announcements while a modal makes the background inert are UNVERIFIED. | Test one-at-a-time and burst behavior with two AT/browser combinations. [Status messages][wcag-status] |
| Button names and role, 4.1.2 | IMPLEMENTED | Native dialog and preview action buttons have visible text. The dismiss icon button supplies a label containing title/message. Browser queried by accessible name. [Dismiss button][toast-dismiss] · [Modal buttons][dialog-events] | Multiple equal titles with different messages can produce equal dismiss names. | Add contextual wording if callers commonly reuse titles. |
| Keyboard, Tab, Shift+Tab and Escape, 2.1.1 and 2.1.2 | IMPLEMENTED | Browser verified both wraps, explicit Cancel and Escape. The confirmation callback ran only through the confirm control in the tested workflow. [Keyboard handler][dialog-tab] · [Cancel event][dialog-labels] | Manual trap fits the current two button endpoints. Future focusable content will require review. | Extend keyboard tests when the content model expands. |
| Initial focus and return focus | PARTIALLY IMPLEMENTED | Normal open focuses Cancel. Escape and confirm restore the retained button, including when its label changes. Disabled-trigger probe ends on `BODY`. [Effect][dialog-focus] · [Cleanup][dialog-restore] | A caller removing or disabling its button can lose workflow context. | Accept a logical fallback focus target or provide a caller hook when restoration fails. [APG][apg] |
| Visible and unobscured keyboard focus, 2.4.7/2.4.11 | PARTIALLY IMPLEMENTED | Source defines a 2 px focus ring with 3 px offset. The browser confirmed focus-visible on Cancel. At 320×568 the focused Show error button can be covered by a toast. [Focus CSS][css-focus] · [Viewport][toast-css-viewport] · [Evidence](../../issue-58-audit-evidence/probe-toast-overlap.png) | A sliver of the external outline may remain while the element itself is entirely covered. This is an AA concern. | Reserve space or reposition the stack and verify keyboard focus across short viewports. [Focus Not Obscured][wcag-focus] |
| Text and control contrast, 1.4.3 and 1.4.11 | IMPLEMENTED for sampled states | Token math gives 9.54:1 dark toast body, 15.05:1 dark title, 6.57:1 white danger-button text, 7.42:1 light toast body and 7.60:1 dark ring against the dark panel. Four axe scans found zero violations for the tested fixtures. [Tokens][feedback-tokens] · [Light tokens][css-light] · [Focus and danger][css-focus] | Sampling does not cover every hover, theme host or stacking state. | Keep contrast checks for every host palette and overlay state. [WCAG contrast][wcag] |
| Target size, 2.5.8 | IMPLEMENTED for measured controls | Dismiss measured 32×32 CSS px on mobile. Cancel measured about 73×44 and confirm 133×44. The sampled controls exceed the 24×24 minimum. [Dismiss CSS][css-dismiss] · [Button CSS][css-buttons] | Dismiss is smaller than the 44 px enhanced target. | Consider a larger hit area where density allows. [Target Size Minimum][wcag-target] |
| Success time limit, 2.2.1 | PARTIALLY IMPLEMENTED as a reusable policy | Browser verified the six-second success timer and pause on hover/focus. Errors persist. [Timer][toast-timer] · [Input handling][toast-events] | Pausing requires reaching the toast, and callers cannot extend or persist a success. Applicability depends on whether the same information is available without a timer. | Provide a persistent option or durable equivalent for important outcomes. [Timing Adjustable][wcag-timing] |
| Reduced motion | IMPLEMENTED | Chromium forced reduced motion and measured toast animation `none` and dialog transition duration `0s`. [Motion override][css-reduced] | This verifies preference handling and does not establish cross-browser coverage. | Preserve the override when motion styles evolve. |

### A1 High — Toast stack can hide a keyboard-focused control

At **320×568**, trigger success and error notifications, Tab to **Remove sample project**, open with Enter, Tab to confirm and activate it. After focus returns to the updated sample button, Shift+Tab to **Show error** and return the viewport to the top with Ctrl+Home. The focused button's measured box was about **103×44 CSS px**, inside an opaque toast rectangle, and nine of nine hit-test points reached the toast. The screenshot still shows part of the outer ring below the card. The W3C AA criterion evaluates the focused component itself, which explains why an outline remnant doesn't resolve the overlap. The fixed stack also covers pointer interaction over its cards. [Toast stack and pointer events][toast-css-viewport] · [Preview buttons][preview-toast-actions] · [Browser reproduction](../../issue-58-audit-evidence/run-browser-audit.mjs) · [Screenshot](../../issue-58-audit-evidence/probe-toast-overlap.png) · [WCAG 2.4.11 explanation][wcag-focus]

**Impact and fix.** Keyboard users can have focus on a control they cannot see. On short viewports reserve space, cap/reflow the visible stack, or adjust it away from the focused control. Add a browser regression test that checks real focus and rendered overlap at 320×568. Blocking this case is the first priority for submission.

### A2 Medium — Focus fallback is missing for unavailable invoking controls

`ConfirmDialog` records `document.activeElement` and calls `focus()` during cleanup when it is still connected. That check accepts a disabled control, and a detached control bypasses the call without choosing another target. A Chromium fixture that disabled the trigger while the dialog was open ended on `BODY` after Escape. The normal preview keeps the same focusable button, so its regular flow passed. Toast dismissal likewise attempts the remembered element without verifying that focus landed. Provide an optional caller-owned fallback and test a delete flow where the triggering row disappears. [Dialog cleanup][dialog-restore] · [Toast restoration][toast-remove] · [Probe](../../issue-58-audit-evidence/run-browser-audit.mjs) · [APG focus restoration][apg]

### A3 Medium — Persistent cards can block a growing FIFO queue

All visible positions can be occupied by distinct persistent errors. A later result then waits for user dismissal, including its live-region announcement. The array has no queue cap, prioritization or overflow policy. A burst of distinct messages causes linear duplicate checks and repeated array copying. The browser verified ordinary FIFO promotion. Persistent-error starvation follows from the queue and timer branches. Establish an overflow mechanism, representative notifications or priority before using this globally on high-volume real workflows. [Append and dedup][queue-add] · [First three positions][queue-visible] · [Success-only timer][toast-timer] · [Visible-only announcements][toast-live]

### A4 Medium — Public toast input contract is implicit and unchecked

Queue normalization calls `trim()` on `title` and `message`. Omitted message or non-string input can throw from the state updater. An unknown variant can enqueue, but gets the non-error glyph, no eligible timer and no matching live-region output. Existing preview calls conform. Define and validate supported payloads at the boundary and add malformed input tests. [Normalization][queue-add] · [State updater][toast-notify] · [Glyph and timer][toast-item] · [Live-region filters][toast-live]

### A5 Medium — Async confirmation has no pending guard or rejection handling

The callback prop is attached to an enabled button and its return value is ignored by the component. A future real destructive call could run again before a pending UI close, and a rejected promise needs caller handling. This is a source-derived risk for asynchronous consumers. The current synchronous sample is unaffected. Define caller ownership of pending and failed states, disable or guard repeat confirmation during a request, and verify that focus and retry both work. Keep authorization and idempotency server-side for any actual destructive API. [Confirm button][dialog-events] · [Preview mutation][preview-remove] · [Server architecture][architecture]

### A6 Low — Native modality does not lock document scrolling

With the preview body temporarily made scrollable in the browser, a wheel gesture outside the open modal moved the page to `scrollY=450`. The open dialog remained modal and background click interaction was blocked. If host screens require frozen background positioning, add a scoped, restored scroll lock and test long content and mobile. The prototype's short desktop content typically hides this concern. [Effect][dialog-focus] · [Overflow styles][css-dialog] · [Probe](../../issue-58-audit-evidence/run-browser-audit.mjs)

### A7 Low — Regression coverage is concentrated in pure queue logic

Checked-in tests cover normalization, duplicates and FIFO behavior. Modal behavior, pause/focus, accessibility semantics and the short viewport are checked by the external audit browser runner only. The workspace scripts have no maintained component or browser suite, and the checkout has no tracked npm lockfile. Preserve a project-owned interaction regression test where tooling permits and make dependency resolution reproducible with the maintainers. [Client scripts][client-scripts] · [Root scripts][root-scripts] · [Queue tests][queue-tests] · [Audit checks](#10-testing-and-verification)

### Review of effects, rendering and maintainability

| Review area | Assessment |
| --- | --- |
| Separation, naming, and reuse | The stateless queue is independently tested, reusable UI has its own subtree, and Preview owns workflow decisions and sample state. `notify`, `removeToast`, `visibleToasts` and `wrapTab` describe their responsibilities. Two similar live-region mapping passes are short and encode different priorities. [Queue][queue-add] · [Context][toast-hook] · [Live regions][toast-live] · [Dialog keyboard][dialog-tab] · [Preview state][preview-state] |
| Hook dependencies and stale closures | Toast timer deps cover variant/pause/close. The animation effect depends on closing, ID and stable remove callback. Provider callbacks use stable state setters and current refs, and functional updates avoid capturing an outdated queue. The dialog effect reads `open` and captures a DOM target per opening, while current callbacks flow through render bindings. [Timer][toast-timer] · [Exit][toast-exit] · [Provider callbacks][toast-notify] · [Modal effect][dialog-focus] |
| Render and allocation cost | Stable context value avoids making queue state part of context updates. The provider still rebuilds derived visible arrays and children of the notification outlet on queue changes. At most three cards have effects. Pending entries still affect linear scans, and the queue has no cap or memoization. This is appropriate for the demo and a scaling consideration for high volume. [Provider and visibility][toast-provider] · [List rendering][toast-list] · [Queue][queue-add] |
| Cleanup, listeners and promises | Each success timer clears its own timeout. React owns element-bound handlers. Animation completion has an unmount guard and `allSettled` handles rejected animation completions. Finite CSS durations are present. A future indefinite animation could delay removal. Modal cleanup calls `close()`. The feature attaches no document listeners and holds no confirmation promise. [Timer][toast-timer] · [Animation cleanup][toast-exit] · [CSS motion][toast-css-card] · [Dialog cleanup][dialog-restore] |
| Races and StrictMode | Functional updates prevent same-render enqueue/removal clobbering and pure queue helpers avoid side effects during updater evaluation. Development browser cases ran with StrictMode enabled. The initially-open mount and externally detached-animation edge cases were reviewed in source only. The async repeated-submit risk is A5. [StrictMode][app-root] · [Callbacks][toast-notify] · [Animation cleanup][toast-exit] |
| Security scope | Preview renders toast and dialog text through JSX, uses no HTML injection sink in these components, and changes no server data. A confirmation dialog controls UX at the client, with real authorization still belonging to the relevant server operation. This is a scoped source review of the feedback change. [Toast text][toast-markup] · [Dialog text][dialog-labels] · [Local mutation][preview-remove] · [Architecture quality attributes][architecture] |

## 10. Testing and verification

Commands were run against the existing checkout and tools. The browser audit used local Vite, Playwright **1.65.1**, installed Chromium **158.0.8127.18**, and axe-core **4.14.0** outside the app dependencies. Test and build counts are separate from diagnostic probes.

| Exact command or check | Exit | Passed / failed | Result and caveats |
| --- | --- | --- | --- |
| `node --version` and `npm.cmd --version` | 0 | — | Node 26.3.1, npm 11.16.0. |
| `npm.cmd ls react react-dom react-router-dom vite @vitejs/plugin-react express prisma --depth=1` | 0 | — | Resolved versions listed in the repository overview. |
| `npm.cmd test` | 0 | 3 / 0 | Client's `node --test` runs three queue tests. Server's `node --test` discovers zero tests. No warnings or errors observed. [Client script][client-scripts] · [Server script][server-scripts] · [Tests][queue-tests] |
| `npm.cmd run build -w client -- --outDir ../../issue-58-audit-evidence/build --configLoader runner` | 0 | — | Production build passed with 36 modules transformed. CSS 8.23 kB and JS 172.82 kB before gzip. Vite warned that the external output directory would not be emptied, which preserved evidence output outside the repository. [Workspace build][root-scripts] · [Vite config][vite] |
| `npm.cmd run check -w server` | 0 | — | Runs `node --check src/server.js`. Syntax only. [Server script][server-scripts] |
| `node ../issue-58-audit-evidence/run-browser-audit.mjs` | 0 | 5 / 0 | Desktop stacking/dedup/route persistence, dialog a11y and keyboard/overflow, mobile and reduced motion, explicit light tokens, and timing/pause/persistent errors/focus return. No collected browser console errors or page exceptions. [Audit runner](../../issue-58-audit-evidence/run-browser-audit.mjs) |
| axe scans within the audit runner | 0 via runner | 4 scans, 0 violations | Desktop stacked toasts, desktop dark modal, mobile dark modal and explicit-light fixture. Tags selected WCAG 2.0/2.1 A/AA plus 2.2 AA. Automated scope excludes real speech and did not catch A1. |
| Browser diagnostics within the runner | 0 via runner | 3 observations | Short viewport: focused Show error fully overlapped, 9/9 points. Disabled trigger fixture: active element `BODY`. Long-page modal fixture: background `scrollY=450`. The runner records these as defects/limitations outside its five pass assertions. |
| `git diff --check` | 0 | — | No whitespace errors in the tracked baseline delta. The report was also checked independently as an untracked file during audit finalization. |
| Project-owned component or integration suite | — | — | No configured browser or component runner in the repo. Audit browser cases above exercise the actual app with existing separate tools. [Client scripts][client-scripts] · [Root scripts][root-scripts] |
| Lint | — | — | No declared lint script or tracked ESLint configuration for the feature. Running a new configuration would exceed the audit scope. [Workspace scripts][root-scripts] · [Client scripts][client-scripts] |
| Type check | — | — | No declared typecheck script or tracked tsconfig. Vite's production transform and server syntax check do not substitute for static type checking. [Client manifest][client-scripts] · [Server script][server-scripts] |

The test run did not use a real screen reader or a second rendering engine. Actual project deletion, rejected network writes, and server authorization have no corresponding integration in the preview. The long-page and disabled-trigger probes are browser-only fixture mutations, with repository files untouched. [Preview handlers][preview-remove] · [Browser runner](../../issue-58-audit-evidence/run-browser-audit.mjs)

## 11. Mapping against the original GitHub issue

I retrieved the open upstream description and acceptance checklist. This table paraphrases the original requirements. Workflow authority comes from the upstream issue and contribution guide. A comment expressing interest does not establish assignment, and mentor approval was not established in this audit. [Issue #58][issue] · [Contribution workflow][contributing]

| Original requirement | Mandatory or optional | Implementation status | Source code evidence | Test evidence | Remaining work |
| --- | --- | --- | --- | --- | --- |
| Reusable success toast | Mandatory | IMPLEMENTED | [Provider][toast-provider] · [Success trigger][preview-toast-actions] | Unit dedupe and browser success/expiry | Resolve A1 before shipping the shared stack. |
| Reusable error toast | Mandatory | IMPLEMENTED | [Error trigger][preview-error-action] · [Alert region][toast-live] | Browser error visibility and persistence | Set overflow policy before high-volume use. |
| Reusable destructive confirmation | Mandatory | IMPLEMENTED | [ConfirmDialog][dialog-api] · [Explicit callback][dialog-events] | Confirm, Cancel, Escape and inert backdrop observed | Add fallback focus coverage for varied callers. |
| Focus management | Mandatory | PARTIALLY IMPLEMENTED | [Dialog effect][dialog-focus] · [Toast removal focus][toast-remove] | Normal cases passed. A1 and disabled-trigger fixture reproduced. | Fix narrow-viewport obstruction and add a logical restoration fallback. |
| Screen-reader announcements | Mandatory | PARTIALLY IMPLEMENTED | [Persistent live regions][toast-live] · [Screen-reader-only styling][css-sr] | DOM text and roles observed. Spoken output unverified. | Run a real AT smoke test and record the result. |
| React and clear page/shared UI separation | Mandatory | IMPLEMENTED | [Root and styles][app-root] · [Preview imports][preview-state] · [Pure queue][queue-add] | Build and unit tests passed | Preserve this boundary when wiring real features. |
| Responsive desktop and mobile layout | Mandatory | PARTIALLY IMPLEMENTED | [Responsive stack][toast-css-viewport] · [Modal sizing][css-dialog] · [Preview grid][css-preview-grid] | 1280 px and 390 px verified. A1 at 320×568. | Run the fixed layout at short and narrow sizes. |
| Loading where applicable | Conditional | NOT APPLICABLE | [Synchronous handlers][preview-remove] | No pending network operation in demo | Provide pending handling if a real async action is introduced. |
| Empty state where applicable | Conditional | IMPLEMENTED | [Sample copy and button state][preview-remove-trigger] · [Conditional viewport][toast-list] | Browser observed empty stack and changed sample state | None for the sample workflow. |
| Error and success states where applicable | Conditional | IMPLEMENTED | [Sample messages][preview-toast-actions] · [Restore feedback][preview-restore] | Both synthetic paths observed | Real API outcomes are future integration. |
| Semantic HTML, labels, keyboard and visible focus | Mandatory | PARTIALLY IMPLEMENTED | [Modal markup and labels][dialog-labels] · [Dismiss naming][toast-dismiss] · [Ring][css-focus] | AX and keyboard checks passed in normal fixtures. A1 reproduced. | Ensure a focus indicator and its control remain visible with stacked messages. |
| Workflow matches the assignment and works at mobile widths | Mandatory checklist | PARTIALLY IMPLEMENTED | [Preview flow][preview-remove-trigger] · [Dialog wiring][preview-dialog] | Demo works at 390 px. Short/narrow overlay uncovered. | Fix A1 and rerun acceptance sequence. |
| Console and control accessibility acceptance | Mandatory checklist | PARTIALLY IMPLEMENTED | [Viewport layering][toast-css-viewport] · [Focus styles][css-focus] | Zero browser console/page errors and zero axe violations in sampled states. Independent keyboard diagnostic failed the practical visibility expectation. | Add the overlap test and AT smoke evidence. |
| Component behavior tested where practical | Mandatory checklist | PARTIALLY IMPLEMENTED | [Checked-in queue tests][queue-tests] · [Test script][client-scripts] | Three durable unit tests and five external browser scenarios | Add maintained browser/component coverage for modal, timers and overlay if maintainers have a supported approach. |
| Include screenshots in the PR | Mandatory checklist | PARTIALLY IMPLEMENTED | [Contribution guide screenshot requirement][pr-expectations] | [Local captures](#8-uiux-and-screenshots) available. PR attachment unverified. | Attach captures of the corrected states to the actual PR. |
| Include `Closes #58` in the PR | Mandatory checklist | UNVERIFIED | [PR template][pr-template] · [Contribution guide][contributing] | No PR body linked to these local changes was validated. | Include the reference when submitting. |
| Use the issue branch naming convention | Mandatory workflow | IMPLEMENTED | [Contribution workflow][contributing] | Git branch and remote ref verified. | Publish the reviewed local changes when authorized. |
| Wait for mentor assignment, one primary contributor | Mandatory workflow | UNVERIFIED | [Issue][issue] · [Contribution workflow][contributing] | Git history cannot establish assignment. | Verify assignment through the upstream tracker before submission. |

**Enhancements outside the original checklist.** Three-slot FIFO, deduplication, pause, semantic persistence, theme tokens and reduced motion are implemented refinements covered in sections 5, 8 and 9. Separate warning/info variants, configurable duration, a global confirmation API, async in-flight protection, scroll locking, and concurrent-confirmation arbitration are absent and should be considered against real feature requirements. A1 remains a direct accessibility and submission concern. [Toast capability table](#5-toast-implementation) · [Confirmation capability table](#6-confirmation-implementation) · [Issue #58][issue]

## 12. Readiness and recommended remaining work

1. Remove the 320×568 focus obstruction. Re-test actual Tab navigation with one through three visible notifications. [A1](#a1-high--toast-stack-can-hide-a-keyboard-focused-control)
2. Provide a logical focus fallback for disappeared or disabled invoking controls and exercise it with a durable regression test. [A2](#a2-medium--focus-fallback-is-missing-for-unavailable-invoking-controls)
3. Verify announcement and modal behavior with a real screen reader, then record the browser and AT combination. Cross-engine spot checks should cover mobile Safari or WebKit and another desktop engine. [Accessibility matrix](#9-accessibility-and-code-quality-findings)
4. Confirm mentor assignment, review the local changes, attach corrected desktop/mobile captures and include `Closes #58` in the PR when authorized. The fork branch currently points at the baseline. [Git snapshot](#2-repository-and-git) · [Contribution requirements][contributing] · [PR checklist][pr-template]
5. Before integrating actual network actions, define the queue overflow policy, payload validation and caller-owned async pending/error behavior according to the target workflow. [A3](#a3-medium--persistent-cards-can-block-a-growing-fifo-queue) · [A4](#a4-medium--public-toast-input-contract-is-implicit-and-unchecked) · [A5](#a5-medium--async-confirmation-has-no-pending-guard-or-rejection-handling)

The code supports a credible mentor walkthrough today. A submission should follow after the reproduced accessibility problem and review evidence are addressed. Production reuse for actual destructive network operations additionally needs repeat-submit and failure behavior at the integration boundary.

## 13. Interview and mentor preparation

### Beginner

1. **What did this work add?** A root-level success/error notification system, a reusable destructive-action dialog, and a preview route that demonstrates both using sample state. [Root][app-root] · [Preview][preview-state] · [Dialog][dialog-api]
2. **Where do I open it?** Follow **UI feedback preview** in the landing footer or open `/feedback`. [Footer][app-footer] · [Routes][app-routes]
3. **Why use React context here?** The feedback outlet belongs to the app root, while callers can live several routes or components below it. The one exposed context value is a stable notify callback. [Root][app-root] · [Context][toast-hook] · [Provider][toast-notify]
4. **How does a page send a toast?** It calls `useToast()` and invokes the returned function with a required message, an optional title, and optionally an error variant. The success preview omits the default variant. [Hook][toast-hook] · [Success button][preview-toast-actions] · [Error button][preview-error-action]
5. **What is different about an error toast?** It uses the error glyph and colors, goes into the alert live region, and stays until dismissed. The success variant uses the status region and timer. [Glyph][toast-markup] · [Timer][toast-timer] · [Live roles][toast-live]
6. **How many notifications can be visible?** Three. The array can also contain waiting items and keeps their insertion order. [Queue selection][queue-visible]
7. **What counts as the same notification?** The exact variant and trimmed title and message all match an existing visible or queued entry. Different severity or title permits a distinct card. [Duplicate match][queue-match] · [Test][queue-tests]
8. **What actually gets deleted in the preview?** A local Boolean changes to mark the sample absent. The UI shows a restore button and then provides a success toast when visible in the queue. [Sample handler][preview-remove] · [Sample action][preview-remove-trigger]
9. **How does the dialog get its title and buttons?** The caller passes the visible title and description plus optional labels. The preview overrides the confirm label with `Remove project`. [Props][dialog-api] · [Preview instance][preview-dialog]
10. **What does pressing Escape do?** The native cancel event is prevented and passed to the caller's `onCancel`. The caller sets the dialog state false and the effect closes the element. [Cancel event][dialog-labels] · [Preview cancel][preview-cancel]
11. **Why does the dialog focus Cancel?** It places focus on the less destructive choice when it opens, and the code uses a ref to that button. [Layout effect][dialog-focus] · [APG guidance][apg]
12. **What makes the interface match DevFlow?** It shares the dark palette, blue accent, inherited font and layout shell, then adds feedback-specific semantic colors and spacing tokens. [Existing CSS][base-css] · [Tokens][feedback-tokens] · [Preview shell][preview-layout]

### Intermediate

13. **How is global state owned?** The root provider has one in-memory array and a ref-based ID counter. Confirmation open state belongs to the preview. Hover, focus and closing are private to each toast. [Provider state][toast-provider] · [Toast state][toast-item] · [Preview state][preview-state]
14. **Why might IDs have gaps?** `notify` increments the sequence first. The updater can then drop a blank or duplicate candidate. The retained ID provides React's stable key. [ID generation][toast-notify] · [Filtering][queue-add] · [Keys][toast-list]
15. **How does the notification lifecycle work?** Enqueue and trim, wait if outside the first three, mount and announce, start a success timer if eligible, set closing on expiry or button activation, wait for animations and remove by ID. [Queue][queue-add] · [Timing][toast-timer] · [Removal][toast-remove]
16. **How does a paused timer resume?** Cleanup subtracts elapsed `performance.now()` time from the remaining budget in a ref. When neither hover nor focus is active, the next effect schedules the remaining value. [Timer cleanup][toast-cleanup] · [Pause handlers][toast-events]
17. **How are timer and animation leaks limited?** The timer is cleared on cleanup. The animation promise callback checks an effect-local mounted flag. Current CSS animations are finite, and reduced-motion can produce an empty animation list. [Timer][toast-timer] · [Exit][toast-exit] · [Motion CSS][css-reduced]
18. **Why keep the live regions mounted?** To have the announcement containers present before their child content changes. The provider adds a keyed entry when a matching visible toast appears. DOM logic was verified, and spoken timing awaits AT testing. [Live region rendering][toast-live]
19. **How is keyboard focus managed in the modal?** `showModal()` places the element in native modality, the effect explicitly focuses Cancel, and `wrapTab` cycles at both endpoints. Cleanup attempts to restore the saved invoking element. [Modal effect][dialog-focus] · [Tab handler][dialog-tab]
20. **How can a destructive operation accidentally run in this preview?** The tested UI routes the removal callback through the explicit confirm button only. Cancel and Escape only set `confirmOpen=false`. A future asynchronous caller needs a separate repeated-submit guard. [Caller wiring][preview-dialog] · [Confirm action][dialog-events]
21. **What happens if a user dismisses a focused toast?** The provider chooses the first non-closing sibling dismiss button or an earlier focused element, then removes the item. [Remove callback][toast-remove] · [Focus capture][toast-list]
22. **Which design patterns are used?** Context provider with a custom hook for commands, controlled component with callbacks for confirmation, and pure immutable transitions for the notification queue. [Provider and hook][toast-hook] · [Props][dialog-api] · [Queue functions][queue-add]
23. **What persists across navigation and reload?** The provider survives route transitions and carries its existing notices. A full document reload remounts the provider and starts with an empty array. The browser audit exercised both. [Mount order][app-root] · [Initial state][toast-provider] · [Runner](../../issue-58-audit-evidence/run-browser-audit.mjs)
24. **Why do the checked-in tests run without a browser?** The tests import only pure queue helpers, use Node assertions, and are discovered by the client `node --test` script. UI interactions use a separate browser harness in the evidence directory. [Test imports][queue-tests] · [Test script][client-scripts] · [Runner](../../issue-58-audit-evidence/run-browser-audit.mjs)

### Advanced

25. **Can rapid enqueues overwrite each other?** The provider uses functional state updates. React can apply each candidate to the latest queue state, so comparing against a closed-over array is avoided. [Notify][toast-notify] · [Dedup][queue-match]
26. **What happens when all three visible notices are persistent errors?** New entries wait for a slot. Because only visible entries render announcement text and errors have no deadline, user dismissal is required to promote the oldest waiting notice. [Visible cap][queue-visible] · [Timer][toast-timer] · [Live regions][toast-live]
27. **What does StrictMode change in this design?** The root enables it. The queue updater stays pure and the ID allocation happens before the updater. Timer and dialog effects have cleanup for repeated setup. The real development app passed the audited interactions under that root. The initially open case was reviewed in source. [Root][app-root] · [Updater][toast-notify] · [Timer cleanup][toast-cleanup] · [Dialog cleanup][dialog-restore]
28. **What if the invoking button disappears on a real delete?** The cleanup detects disconnected triggers and skips their focus call. The component has no logical fallback. In the disabled-control fixture focus ended on BODY. Put the fallback near the workflow, for example another row or list heading. [Restoration][dialog-restore] · [APG][apg]
29. **Why can axe pass while keyboard accessibility still has a defect?** Axe sampled DOM and style rules in four states. The fixed toast stack can still cover a separately focused component when the viewport is short, which required a timed interaction and layout probe. [Viewport CSS][toast-css-viewport] · [A1](#a1-high--toast-stack-can-hide-a-keyboard-focused-control)
30. **What is the difference between modal inertness and scroll locking?** `showModal()` blocks underlying interactions and exposes modality. The checked fixture still scrolled the long document with a wheel gesture, because the component does not change background overflow. [Modal effect][dialog-focus] · [CSS sizing][css-dialog] · [A6](#a6-low--native-modality-does-not-lock-document-scrolling)
31. **How would you extend this to an asynchronous delete endpoint?** Keep the callback and operation in the feature, add a pending guard and feedback on rejection, ensure a logical post-delete focus target, and enforce authorization and idempotency at the server boundary. The present demo updates state synchronously. [Current confirm button][dialog-events] · [Preview handler][preview-remove] · [Architecture quality attributes][architecture]
32. **How would you scale notifications across a busy app?** Define a valid input contract and a bounded overflow/priority policy. Keep state updates functional and test whether high-priority announcements can surface when persistent cards fill the viewport. These policies are future changes. [Queue scan][queue-add] · [Visibility cap][queue-visible] · [A3](#a3-medium--persistent-cards-can-block-a-growing-fifo-queue)
33. **What evidence would let you make stronger accessibility claims?** A regression test of keyboard focus at 320×568, real AT announcements for bursts and errors, unavailable-trigger return focus, and a second rendering engine. The current evidence covers Chromium and four axe fixture scans. [Accessibility matrix](#9-accessibility-and-code-quality-findings) · [Verification](#10-testing-and-verification)

## 14. Evidence-based evaluation

| Category | Score | Justification |
| --- | ---: | --- |
| Functional correctness | 16/20 | Success/error, local confirm/cancel and FIFO/pause behavior passed. Narrow-screen overlap and trigger fallback gaps affect functional use. [Browser verification](#10-testing-and-verification) · [Findings](#9-accessibility-and-code-quality-findings) |
| Architecture and reusability | 12/15 | Clean boundary between root context, pure queue, controlled dialog and feature state. The contract lacks durable overflow and async policies for broader reuse. [State ownership](#33-state-ownership) · [Component reference](#4-component-and-function-reference) |
| Code quality | 12/15 | Functional updates, stable callbacks and cleanup are clear. Input shape and future repeated confirmation are unguarded. [Review of effects](#review-of-effects-rendering-and-maintainability) · [Queue input][queue-add] · [Confirm binding][dialog-events] |
| Accessibility | 10/15 | Native modality and named controls, keyboard loops, semantic live regions and motion preference pass relevant scoped observations. A1, unavailable-trigger fallback and unverified AT speech reduce the score. [Accessibility table](#9-accessibility-and-code-quality-findings) |
| UI/UX quality | 8/10 | Cohesive dark styling and readable measured desktop/mobile views. Short-viewport overlap and reliance on host theme coordination remain. [UI design and images](#8-uiux-and-screenshots) |
| Application integration | 7/10 | Root context is genuinely shared, and the preview is reachable and demonstrates both systems. Usage remains a single local workflow with no domain API. [Coverage matrix](#7-integration-coverage) |
| Testing and reliability | 6/10 | Three repeatable queue tests and a green build. Browser checks are external to repository test scripts, and cross-engine/AT confirmation remains outstanding. [Test records](#10-testing-and-verification) |
| Documentation | 4/5 | Preview and this audit provide usage, architecture and evidence. A maintainer-facing API contract and PR attachment package are outstanding. [Component reference](#4-component-and-function-reference) · [PR requirements](#11-mapping-against-the-original-github-issue) |
| **Total** | **75/100** | Scope and score reflect the audited working tree and observed tests. |

### Direct answers

1. **What exactly did Codex build?** A two-variant root notification service, three-slot FIFO presentation with deduplication, a native controlled destructive confirmation component, feedback-specific tokens and motion styles, a live preview, and queue unit tests. [Implementation reference](#4-component-and-function-reference)
2. **Which files changed?** Modified `client/package.json`, `client/src/App.jsx` and `client/src/main.jsx`. Added `FeedbackPreview.jsx`, the four files under `client/src/ui/feedback`, and `client/test/toastQueue.test.js`. The audit separately adds this report. [File inventory](#2-repository-and-git)
3. **How does the complete implementation work?** A preview event either dispatches an immutable queue update through context or opens the controlled modal. An explicit confirm updates the local sample, dismisses the modal and dispatches a success toast. Cards announce when visible and run their own dismissal lifecycle. [Toast flow](#5-toast-implementation) · [Confirmation flow](#6-confirmation-implementation)
4. **Which original requirements are satisfied?** Reusable success and error notifications, reusable destructive confirmation, React separation, the sample success/error/empty interactions, and several verified keyboard/semantic behaviors. The original checklist also asks for mobile accessibility and submission evidence, which have outstanding items. [Original mapping](#11-mapping-against-the-original-github-issue)
5. **Which requirements are missing or incomplete?** Short-viewport focus visibility, fallback restoration coverage, verified spoken AT behavior, project-owned UI regression coverage, and verified PR attachments and issue reference. Warning/info, async guard, a confirmation provider and duration customization are outside the original mandatory feature wording. [Original mapping](#11-mapping-against-the-original-github-issue)
6. **Are there critical bugs?** The highest severity found was **High**, the fixed stack covering a focused control on a short viewport. [A1](#a1-high--toast-stack-can-hide-a-keyboard-focused-control)
7. **Is it production-ready?** The evidence supports the preview and basic reusable interactions. General production reuse should follow the focus fixes and accessibility verification. Real network mutations need their own pending/error and authorization design. [Findings](#9-accessibility-and-code-quality-findings) · [Readiness](#12-readiness-and-recommended-remaining-work)
8. **Is it ready for PR submission?** Hold the submission PR for A1, review evidence and assignment verification. The local changes are available for a mentor walkthrough, and the remote ref still points at the baseline. [Git snapshot](#2-repository-and-git) · [Readiness](#12-readiness-and-recommended-remaining-work)
9. **What should I learn before explaining it to my mentor?** Explain the mount scope, pure functional queue updates, timing cleanup, native modality, the difference between in-page and native focus behavior, and why DOM live-region tests differ from screen-reader speech. [Interview preparation](#13-interview-and-mentor-preparation)
10. **What should be fixed before submission?** Start with narrow-screen focus visibility and a regression test, then cover unavailable-trigger focus and run an AT smoke test. Confirm mentor assignment and include corrected screenshots and the issue reference in the PR. [Ordered remaining work](#12-readiness-and-recommended-remaining-work)

## Conclusion

Issue #58 has a coherent small implementation with a clear root-level toast API and a reusable controlled dialog. The audit confirms those behaviors in the live app and isolates a concrete responsive focus problem. Addressing that problem and recording the missing accessibility evidence will move the implementation from a good walkthrough to a defensible submission. [Evidence and results](#10-testing-and-verification) · [Readiness](#12-readiness-and-recommended-remaining-work)

[issue]: https://github.com/rajan9test/DevFlow-Collaborative-Project-Management-Platform/issues/58
[wcag]: https://www.w3.org/TR/WCAG22/
[apg]: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
[wcag-status]: https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html
[wcag-focus]: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
[wcag-target]: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
[wcag-timing]: https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html
[root-scripts]: ../package.json#L5
[client-scripts]: ../client/package.json#L6
[client-deps]: ../client/package.json#L12
[server-scripts]: ../server/package.json#L6
[server-deps]: ../server/package.json#L15
[vite]: ../client/vite.config.js#L3
[compose]: ../docker-compose.yml#L2
[architecture]: ../ARCHITECTURE.md#L11
[contributing]: ../CONTRIBUTING.md#L3
[pr-expectations]: ../CONTRIBUTING.md#L12
[pr-template]: ../.github/PULL_REQUEST_TEMPLATE.md#L4
[server-entry]: ../server/src/server.js#L1
[server-routes]: ../server/src/app.js#L17
[base-css]: ../client/src/styles.css#L1
[app-root]: ../client/src/main.jsx#L5
[app-home]: ../client/src/App.jsx#L4
[app-footer]: ../client/src/App.jsx#L14
[app-routes]: ../client/src/App.jsx#L21
[preview-state]: ../client/src/pages/FeedbackPreview.jsx#L6
[preview-remove]: ../client/src/pages/FeedbackPreview.jsx#L11
[preview-restore]: ../client/src/pages/FeedbackPreview.jsx#L20
[preview-layout]: ../client/src/pages/FeedbackPreview.jsx#L28
[preview-toast-actions]: ../client/src/pages/FeedbackPreview.jsx#L43
[preview-error-action]: ../client/src/pages/FeedbackPreview.jsx#L57
[preview-remove-trigger]: ../client/src/pages/FeedbackPreview.jsx#L68
[preview-dialog]: ../client/src/pages/FeedbackPreview.jsx#L83
[preview-cancel]: ../client/src/pages/FeedbackPreview.jsx#L89
[dialog-api]: ../client/src/ui/feedback/ConfirmDialog.jsx#L3
[dialog-focus]: ../client/src/ui/feedback/ConfirmDialog.jsx#L18
[dialog-restore]: ../client/src/ui/feedback/ConfirmDialog.jsx#L26
[dialog-tab]: ../client/src/ui/feedback/ConfirmDialog.jsx#L32
[dialog-labels]: ../client/src/ui/feedback/ConfirmDialog.jsx#L44
[dialog-events]: ../client/src/ui/feedback/ConfirmDialog.jsx#L55
[toast-hook]: ../client/src/ui/feedback/ToastProvider.jsx#L4
[toast-item]: ../client/src/ui/feedback/ToastProvider.jsx#L13
[toast-timer]: ../client/src/ui/feedback/ToastProvider.jsx#L22
[toast-cleanup]: ../client/src/ui/feedback/ToastProvider.jsx#L25
[toast-exit]: ../client/src/ui/feedback/ToastProvider.jsx#L33
[toast-events]: ../client/src/ui/feedback/ToastProvider.jsx#L51
[toast-markup]: ../client/src/ui/feedback/ToastProvider.jsx#L61
[toast-dismiss]: ../client/src/ui/feedback/ToastProvider.jsx#L68
[toast-provider]: ../client/src/ui/feedback/ToastProvider.jsx#L80
[toast-notify]: ../client/src/ui/feedback/ToastProvider.jsx#L87
[toast-remove]: ../client/src/ui/feedback/ToastProvider.jsx#L92
[toast-live]: ../client/src/ui/feedback/ToastProvider.jsx#L104
[toast-list]: ../client/src/ui/feedback/ToastProvider.jsx#L114
[queue-add]: ../client/src/ui/feedback/toastQueue.js#L3
[queue-match]: ../client/src/ui/feedback/toastQueue.js#L7
[queue-remove]: ../client/src/ui/feedback/toastQueue.js#L15
[queue-visible]: ../client/src/ui/feedback/toastQueue.js#L19
[queue-tests]: ../client/test/toastQueue.node.js#L5
[feedback-tokens]: ../client/src/ui/feedback/feedback.css#L1
[css-light]: ../client/src/ui/feedback/feedback.css#L26
[css-sr]: ../client/src/ui/feedback/feedback.css#L43
[css-buttons]: ../client/src/ui/feedback/feedback.css#L61
[css-danger]: ../client/src/ui/feedback/feedback.css#L87
[css-focus]: ../client/src/ui/feedback/feedback.css#L101
[toast-css-viewport]: ../client/src/ui/feedback/feedback.css#L117
[toast-css-card]: ../client/src/ui/feedback/feedback.css#L133
[toast-css-variants]: ../client/src/ui/feedback/feedback.css#L152
[css-toast-text]: ../client/src/ui/feedback/feedback.css#L163
[css-dismiss]: ../client/src/ui/feedback/feedback.css#L181
[css-dialog]: ../client/src/ui/feedback/feedback.css#L202
[css-dialog-title]: ../client/src/ui/feedback/feedback.css#L245
[css-dialog-actions]: ../client/src/ui/feedback/feedback.css#L258
[css-preview]: ../client/src/ui/feedback/feedback.css#L282
[css-preview-grid]: ../client/src/ui/feedback/feedback.css#L296
[css-reduced]: ../client/src/ui/feedback/feedback.css#L321
