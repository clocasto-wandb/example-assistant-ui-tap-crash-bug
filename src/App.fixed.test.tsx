import {describe, it, expect, vi, afterEach} from 'vitest';
import {render, screen, act, cleanup} from '@testing-library/react';
import App from './App';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/**
 * These tests verify that the patch fixes the crash from assistant-ui#3652.
 *
 * Run `npm run test:fixed` to apply the patch and run these tests.
 * All scenarios that previously crashed should now pass without error.
 */

describe('tapClientLookup crash — FIXED (assistant-ui#3652)', () => {
  it('does NOT crash: close → open → new chat (legacy, patched)', async () => {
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

    expect(screen.queryByTestId('error-boundary')).toBeNull();
  });

  it('does NOT crash: concurrent render mode (createRoot)', async () => {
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

  it('does NOT crash: new chat without close/open cycle (legacy, patched)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<App />, {legacyRoot: true});

    await act(async () => {
      screen.getByTestId('new-chat').click();
    });

    expect(screen.queryByTestId('error-boundary')).toBeNull();
  });
});