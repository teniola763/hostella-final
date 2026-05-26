/**
 * ThemeContext.tsx
 * Sets data-theme="girls" or data-theme="boys" on <html>
 * based on the signed-in user's gender profile.
 *
 * Uses sessionStorage caching to avoid the "purple flash"
 * that occurs on reload while profile data loads from the DB.
 */
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/contexts/AuthContext';

export type Theme = 'girls' | 'boys' | 'neutral';

interface ThemeContextType {
  theme: Theme;
  setThemeOverride: (t: Theme | null) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'neutral',
  setThemeOverride: () => {},
});

// ─── Helper: Read cached gender from sessionStorage ─────
function getCachedTheme(): Theme | null {
  const cached = sessionStorage.getItem('user_theme');
  if (cached === 'girls' || cached === 'boys') return cached;
  return null;
}

// ─── Helper: Save theme to sessionStorage ───────────────
function cacheTheme(theme: Theme) {
  if (theme === 'girls' || theme === 'boys') {
    sessionStorage.setItem('user_theme', theme);
  } else {
    sessionStorage.removeItem('user_theme');
  }
}

// ─── Apply theme to <html> immediately on script load ──
// This runs BEFORE React mounts, eliminating the purple flash
const initialTheme = getCachedTheme();
if (typeof document !== 'undefined' && initialTheme) {
  document.documentElement.setAttribute('data-theme', initialTheme);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const [override, setOverride] = useState<Theme | null>(null);

  // Initialize from cache to avoid flash
  const [theme, setTheme] = useState<Theme>(
    () => getCachedTheme() || 'neutral'
  );

  // Update theme when profile loads
  useEffect(() => {
    const userGender = (profile as any)?.gender;
    const derived: Theme =
      override ??
      (userGender === 'female'
        ? 'girls'
        : userGender === 'male'
        ? 'boys'
        : getCachedTheme() || 'neutral');

    setTheme(derived);
    cacheTheme(derived);

    const root = document.documentElement;
    if (derived === 'neutral') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', derived);
    }
  }, [profile, override]);

  return (
    <ThemeContext.Provider value={{ theme, setThemeOverride: setOverride }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}