export const themes = [
  { id: 'graphite', name: 'Graphite', description: 'The quiet, dark original', background: '#1d1e20', sidebar: '#17181a', accent: '#b9c9f3', ink: '#f1f1f3', mode: 'dark' },
  { id: 'pearl', name: 'Pearl', description: 'A clean, familiar canvas', background: '#fdfdfc', sidebar: '#f1f2f4', accent: '#285cc4', ink: '#24272d', mode: 'light' },
  { id: 'midnight', name: 'Midnight', description: 'Deep navy, after hours', background: '#141c2b', sidebar: '#101725', accent: '#a6c9ff', ink: '#edf2fa', mode: 'dark' },
  { id: 'ocean', name: 'Ocean', description: 'An airy blue workspace', background: '#fafdfd', sidebar: '#dff2f5', accent: '#08677f', ink: '#20333b', mode: 'light' },
  { id: 'forest', name: 'Forest', description: 'Calm green, soft contrast', background: '#19231f', sidebar: '#141d19', accent: '#a6d8ba', ink: '#edf4ef', mode: 'dark' },
  { id: 'amber', name: 'Amber', description: 'Warm paper, focused work', background: '#fcf9f2', sidebar: '#f0e9da', accent: '#8a531b', ink: '#352d24', mode: 'light' },
  { id: 'rose', name: 'Rose', description: 'A softer change of scene', background: '#fffafb', sidebar: '#f5e6eb', accent: '#a3355b', ink: '#382b32', mode: 'light' },
] as const

export type ThemeID = typeof themes[number]['id']
export function themeID(value: unknown): ThemeID {
  return themes.find(theme => theme.id === value)?.id || 'graphite'
}
