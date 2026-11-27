import type { CSSProperties } from 'react'
import { Check, Palette } from '@phosphor-icons/react'
import { themes, type ThemeID } from './themes'

export function ThemePicker({ selected, choose, disabled = false }: { selected: ThemeID; choose: (id: ThemeID) => void; disabled?: boolean }) {
  return <div className="theme-picker" role="group" aria-label="Color style">
    {themes.map(theme => <button key={theme.id} className={`theme-option ${selected === theme.id ? 'selected' : ''}`} aria-pressed={selected === theme.id} disabled={disabled} onClick={() => choose(theme.id)} style={{ '--preview-bg': theme.background, '--preview-sidebar': theme.sidebar, '--preview-accent': theme.accent, '--preview-ink': theme.ink } as CSSProperties}>
      <span className="theme-preview" aria-hidden="true"><span className="theme-preview-sidebar"><i /><i /><i /></span><span className="theme-preview-main"><Palette size={13} /><span /><b /></span></span>
      <span className="theme-option-title">{theme.name}{selected === theme.id && <Check size={14} weight="bold" />}</span><small>{theme.description}</small>
    </button>)}
  </div>
}
