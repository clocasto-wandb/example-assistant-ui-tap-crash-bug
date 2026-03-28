import {describe, it, expect, vi, afterEach} from 'vitest';
import {render, screen, act, cleanup} from '@testing-library/react';
import App from './App';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/**
 * These tests exercise the tapClientLookup crash from assistant-ui#3652.
 *
 * The crash only occurs in legacy render mode (ReactDOM.render), so we pass
 * `legacyRoot: true` to RTL's render(). Without this, RTL uses createRoot
 * (concurrent mode) which has tearing protection that prevents the crash.
 *
 * Run `npm test` to reproduce the crash.
 * Run `npm run test:fixed` to apply the patch and verify it's fixed.
 */

describe('tapClientLookup crash (assistant-ui#3652)', () => {
  it('crashes: close → open → new chat (legacy render mode)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<App />, {legacyRoot: true});

    await act(async () => {
      screen.getByTestId('toggle-chat').click();
    });

    await act(async () => {
      screen.getByTestId('toggle-chat').click();
    });

    await act(async () => {
      screen.getByTestId('new-chat').click();
    });

    expect(screen.queryByTestId('error-boundary')).toBeTruthy();
  });

  it('does NOT crash: same steps in concurrent render mode (createRoot)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<App />);

    await act(async () => {
      screen.getByTestId('toggle-chat').click();
    });

    await act(async () => {
      screen.getByTestId('toggle-chat').click();
    });

    await act(async () => {
      screen.getByTestId('new-chat').click();
    });

    expect(screen.queryByTestId('error-boundary')).toBeNull();
  });

  it('crashes: new chat without close/open cycle (legacy, jsdom-specific)', async () => {
    // In the browser, the crash requires a remount cycle before switching
    // threads. In jsdom's legacy mode, it crashes even without remount.
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<App />, {legacyRoot: true});

    await act(async () => {
      screen.getByTestId('new-chat').click();
    });

    expect(screen.queryByTestId('error-boundary')).toBeTruthy();
  });
});