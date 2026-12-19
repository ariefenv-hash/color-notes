import type { M3ThemeTokens, ThemeVariant } from './drop-in';

export interface SiteState {
  seed: string;
  setSeed: (hex: string) => void;
  seedName: string;
  variant: ThemeVariant;
  setVariant: (v: ThemeVariant) => void;
  dark: boolean;
  setDark: (v: boolean) => void;
  theme: M3ThemeTokens;
  lightTheme: M3ThemeTokens;
  darkTheme: M3ThemeTokens;
}
