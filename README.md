# `tapClientLookup` crash reproduction

Minimal reproduction for [assistant-ui/assistant-ui#3652](https://github.com/assistant-ui/assistant-ui/issues/3652). React 18.3.1, @assistant-ui/react 0.12.21.

## The bug

Switching to a new thread crashes with `tapClientLookup: Index 0 out of bounds (length: 0)` when:

1. The chat thread has been unmounted and remounted (runtime provider stays mounted)
2. The app uses `ReactDOM.render()` (legacy mode) — **does not crash with `createRoot()`**
3. The thread has at least one message

```
Uncaught Error: tapClientLookup: Index 0 out of bounds (length: 0)
    at Object.get (tapClientLookup.ts)
    at message (thread-runtime-client.ts)
    at Proxy.template (tapClientResource.ts)
    at Object.get (useRuntimeState.ts)
    at Object.message (useAuiState.ts)
    at ProxiedAssistantStateProxyHandler.get (proxied-assistant-state.ts)
    at useAuiState.ts:getSnapshot
    at useAuiState.ts:selector
    at updateSyncExternalStore (react-dom)
    at Object.useSyncExternalStore (react-dom)
```

## Usage

```sh
npm install
npm test              # reproduces the crash (legacy mode)
npm run test:fixed    # applies a patch, verifies crash is fixed
npm run test:all      # both suites
npm run dev           # manual repro in browser
```

Default state after install is unpatched. `npm run revert-fix` returns to unpatched after running `test:fixed`.

## Analysis

> Based on source code reading. The crash path through `updateSyncExternalStore` is confirmed by the stack trace. The concurrent mode explanation is a hypothesis.

`switchToNewThread()` creates a new thread (0 messages) and calls `notifySubscribers()`. React's `handleStoreChange` calls `checkIfSnapshotChanged`, which calls `getSnapshot()` on stale message children — `tapClientLookup` throws, but this is caught (try-catch). React then calls `forceStoreRerender(fiber)` to re-render the stale child. During that re-render, `updateSyncExternalStore` calls `getSnapshot()` again — **without** try-catch. Same throw, uncaught this time.

Concurrent mode avoids this because `pushStoreConsistencyCheck` (gated behind `!includesBlockingLane`) triggers a re-render from the root before the stale child's `getSnapshot()` runs. Legacy mode always uses blocking lanes, so the consistency check is never registered.

## Key files

- `src/main.tsx` — uses `ReactDOM.render()` (required for the crash)
- `src/App.tsx` — ~100-line minimal app
- `patches/` — `useAuiState` / `useRuntimeState` fix (wraps `getSnapshot` in try-catch)