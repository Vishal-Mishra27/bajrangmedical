import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider, ThemeToggle, useTheme } from './theme';

function CurrentTheme() {
  const { theme } = useTheme();
  return <span data-testid="current">{theme}</span>;
}

function renderTheme() {
  return render(
    <ThemeProvider>
      <CurrentTheme />
      <ThemeToggle />
    </ThemeProvider>,
  );
}

let savedStorage: Storage | undefined;
const data = new Map<string, string>();
const storage: Storage = {
  get length() { return data.size; },
  clear: () => data.clear(),
  getItem: (key) => data.get(key) ?? null,
  key: (index) => [...data.keys()][index] ?? null,
  removeItem: (key) => { data.delete(key); },
  setItem: (key, value) => { data.set(key, String(value)); },
};

describe('Theme switcher', () => {
  beforeEach(() => {
    savedStorage = window.localStorage;
    Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
    data.clear();
    delete document.documentElement.dataset.theme;
    window.history.replaceState({}, '', '/');
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', '#0E4F42');
  });

  afterEach(() => {
    if (savedStorage) Object.defineProperty(window, 'localStorage', { value: savedStorage, configurable: true });
  });

  it('defaults to the original Pine & Brass theme', () => {
    renderTheme();
    expect(screen.getByTestId('current')).toHaveTextContent('pine');
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(screen.getByRole('button', { name: 'Switch to Saffron color theme' })).toBeInTheDocument();
  });

  it('switches to the logo-based Saffron theme and saves the choice', () => {
    renderTheme();
    fireEvent.click(screen.getByRole('button', { name: 'Switch to Saffron color theme' }));
    expect(screen.getByTestId('current')).toHaveTextContent('saffron');
    expect(document.documentElement.dataset.theme).toBe('saffron');
    expect(window.localStorage.getItem('pharmacy-theme')).toBe('saffron');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#4D2B11');

    fireEvent.click(screen.getByRole('button', { name: 'Switch to Pine color theme' }));
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(window.localStorage.getItem('pharmacy-theme')).toBe('pine');
  });

  it('restores a saved Saffron preference and supports ?theme= preview links', () => {
    window.localStorage.setItem('pharmacy-theme', 'saffron');
    renderTheme();
    expect(document.documentElement.dataset.theme).toBe('saffron');

    window.localStorage.setItem('pharmacy-theme', 'saffron');
    window.history.replaceState({}, '', '/?theme=pine');
    renderTheme();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });
});
