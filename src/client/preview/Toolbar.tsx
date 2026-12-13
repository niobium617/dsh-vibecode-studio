// Keep the preview controls on one row. Diagnostics and secondary tools open on demand.
import { CounterClockwiseClockIcon, DotsHorizontalIcon, Link2Icon, ReloadIcon } from '@radix-ui/react-icons'
import { setActiveTab } from '../shell/store'
import * as React from 'react'
import type { TargetKind, TargetViewport } from '../../contracts/target'
import type {
  PreviewSessionSnapshot,
  PreviewTargetSummary,
} from '../../contracts/transport'
import { createTranslator, type Locale } from '../i18n'
import { PickToggle } from '../inspect/Picker'
import { isLocalPreviewUrl } from './local-url'
import type { PreviewTransportStats } from './transport'

export type ToolbarBusy = 'start' | 'stop' | 'navigate' | 'reload' | 'viewport' | null

export interface StageSize {
  readonly width: number
  readonly height: number
}

export interface ToolbarProps {
  readonly queued?: number
  readonly tools?: React.ReactNode
  readonly inline?: boolean
  onInlineChange?(): void
  readonly locale?: Locale
  readonly snapshot: PreviewSessionSnapshot | null
  readonly targets: readonly PreviewTargetSummary[]
  readonly kind: TargetKind
  readonly url: string
  readonly busy: ToolbarBusy
  readonly stats: PreviewTransportStats | null
  /** Measured preview stage, used by the "fit panel" viewport preset. */
  readonly stageSize?: StageSize | null
  /** Pick mode is on in the target page (T027). */
  readonly picking?: boolean
  /** The live target advertises `pick`; the toggle disables itself otherwise. */
  readonly canPick?: boolean
  onKindChange(kind: TargetKind): void
  onUrlChange(url: string): void
  /** Submits the URL: starts an idle session, navigates a live one. */
  onSubmit(): void
  onStop(): void
  onReload(): void
  onViewportChange(viewport: Pick<TargetViewport, 'width' | 'height'>): void
  onOpenExternal(): void
  /** Toggles pick mode; omitted hosts and idle sessions render no toggle. */
  onPickToggle?(): void
}

/** Built-in presets; custom sizes live in Settings → Preview. */
export const VIEWPORT_PRESETS: readonly Pick<TargetViewport, 'width' | 'height'>[] = [
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
]

/** Host validation range (`preview.session.viewport`). */
const VIEWPORT_MIN = 64
const VIEWPORT_MAX = 7680

function clampViewport(value: number): number {
  return Math.min(VIEWPORT_MAX, Math.max(VIEWPORT_MIN, value))
}

const rootStyle: React.CSSProperties = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: 7,
  minWidth: 0,
  padding: '10px 12px',
  borderBottom: '1px solid var(--dsw-border-color, rgba(127,127,127,.16))',
  fontSize: 13,
}

/** T053: advisory "files changed" chip next to the ready label. */
const staleChipStyle: React.CSSProperties = {
  flex: '0 0 auto',
  padding: '0 5px',
  borderRadius: 999,
  border: '1px solid var(--dsw-warning-color, #d29922)',
  color: 'var(--dsw-warning-color, #d29922)',
  fontSize: 11,
  lineHeight: '16px',
  whiteSpace: 'nowrap',
}

const addressRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  minWidth: 0,
  flex: 1,
  border: '1px solid var(--dsw-border-color, rgba(127,127,127,.26))',
  borderRadius: 10,
  height: 34,
  padding: '0 2px',
}

const inputStyle: React.CSSProperties = {
  flex: 1, minWidth: 0, font: 'inherit', border: 'none',
  background: 'transparent', color: 'inherit', height: 28,
}

const iconButtonStyle: React.CSSProperties = {
  position: 'relative', display: 'grid', placeItems: 'center', width: 30, height: 30,
  flexShrink: 0, padding: 0, borderRadius: 7, border: 'none', background: 'transparent',
  color: 'inherit', cursor: 'pointer', font: 'inherit',
}

const popoverStyle: React.CSSProperties = {
  position: 'absolute',
  top: 'calc(100% + 4px)',
  right: 0,
  zIndex: 20,
  minWidth: 210,
  maxHeight: '70vh',
  overflow: 'auto',
  maxWidth: 280,
  display: 'grid',
  gap: 4,
  padding: 8,
  border: '1px solid var(--dsw-border-color, rgba(127, 127, 127, 0.4))',
  borderRadius: 12,
  background: 'var(--dsw-surface-color, Canvas)',
  color: 'var(--dsw-text-primary, CanvasText)',
  boxShadow: '0 6px 24px rgba(25, 37, 61, .14)',
  font: '12px/1.5 system-ui, sans-serif',
}

const detailsPopoverStyle: React.CSSProperties = {
  ...popoverStyle,
  left: 0,
  right: 'auto',
  minWidth: 200,
}

const menuItemStyle: React.CSSProperties = {
  font: 'inherit',
  textAlign: 'left',
  padding: '4px 6px',
  border: 'none',
  borderRadius: 4,
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
}

const menuLabelStyle: React.CSSProperties = {
  opacity: 0.65,
  font: '11px/1.4 system-ui, sans-serif',
}

const presetRowStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 4,
}

const presetStyle: React.CSSProperties = {
  font: '11px/1.4 system-ui, sans-serif',
  padding: '2px 8px',
  border: '1px solid var(--dsw-border-color, rgba(127, 127, 127, 0.4))',
  borderRadius: 999,
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
}

const detailRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 12,
  minWidth: 0,
}

const detailValueStyle: React.CSSProperties = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  textAlign: 'right',
}

const dividerStyle: React.CSSProperties = {
  height: 1,
  margin: '2px 0',
  background: 'var(--dsw-border-color, rgba(127, 127, 127, 0.3))',
}

function presetLabel(preset: Pick<TargetViewport, 'width' | 'height'>): string {
  return `${preset.width} × ${preset.height}`
}

export function Toolbar({
  tools,
  queued = 0,
  inline,
  onInlineChange,
  locale,
  snapshot,
  targets,
  kind,
  url,
  busy,
  stats,
  stageSize,
  picking = false,
  canPick = false,
  onKindChange,
  onUrlChange,
  onSubmit,
  onStop,
  onReload,
  onViewportChange,
  onOpenExternal,
  onPickToggle,
}: ToolbarProps): React.ReactElement {
  const t = React.useMemo(() => createTranslator(locale ?? 'en'), [locale])
  const state = snapshot?.status ?? 'idle'
  const ready = state === 'ready'
  const failed = state === 'failed'
  const disabled = busy !== null
  const currentUrl = snapshot?.url ?? url
  const canOpenExternal = ready && isLocalPreviewUrl(currentUrl)

  const [detailsOpen, setDetailsOpen] = React.useState(false)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const detailsRef = React.useRef<HTMLDivElement | null>(null)
  const menuRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    if (!menuOpen && !detailsOpen) return
    const onPointerDown = (event: Event): void => {
      if (event.target instanceof Element && !event.target.closest('[data-vibe-status]') &&
          !detailsRef.current?.contains(event.target)) setDetailsOpen(false)
      const node = menuRef.current
      if (node !== null && event.target instanceof Node && !node.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [menuOpen, detailsOpen])

  React.useEffect(() => {
    if (!ready) {
      setDetailsOpen(false)
      setMenuOpen(false)
    }
  }, [ready])

  React.useEffect(() => {
    if (!menuOpen && !detailsOpen) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      setDetailsOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen, detailsOpen])

  const stateLabel =
    state === 'ready'
      ? t('preview.state.ready')
      : state === 'failed'
        ? t('preview.state.failed')
        : t('preview.state.idle')
  const modeLabel =
    stats?.mode === 'stream'
      ? t('preview.mode.stream')
      : stats?.mode === 'pull'
        ? t('preview.mode.pull')
        : t('preview.mode.idle')
  const submitLabel =
    busy === 'navigate'
      ? t('preview.navigate.busy')
      : ready
        ? t('preview.go')
        : busy === 'start'
          ? t('preview.start.busy')
          : t('preview.start')
  const targetOptions: readonly PreviewTargetSummary[] =
    targets.length > 0 ? targets : [{ id: 'web', kind: 'web' }]
  const adaptiveSize: StageSize | null =
    stageSize && stageSize.width >= VIEWPORT_MIN && stageSize.height >= VIEWPORT_MIN
      ? {
          width: clampViewport(Math.round(stageSize.width)),
          height: clampViewport(Math.round(stageSize.height)),
        }
      : null

  const closeMenu = (): void => setMenuOpen(false)

  return (
    <div style={rootStyle}>
      <form
        style={addressRowStyle}
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <button
          type="button"
          data-vibe-status="1"
          data-state={state}
          aria-expanded={detailsOpen}
          aria-controls="vibe-preview-details"
          aria-label={t('preview.status.details')}
          title={stateLabel + (ready ? ' · ' + snapshot?.fps + ' fps' : '')}
          style={iconButtonStyle}
          onClick={() => setDetailsOpen((value) => !value)}
        >
          <Link2Icon width={17} height={17} aria-hidden />
        </button>
        <input
          id="vibe-preview-url"
          type="url"
          aria-label={t('preview.url.label')}
          value={url}
          placeholder="http://127.0.0.1:4320"
          spellCheck={false}
          autoComplete="off"
          disabled={disabled}
          onChange={(event) => onUrlChange(event.target.value)}
          style={inputStyle}
        />
        {!ready || url.trim() !== currentUrl ? (
          <button type="submit" disabled={disabled}
            style={{ ...iconButtonStyle, width: 'auto', paddingInline: 8, color: '#3668ee' }}>
            {submitLabel}
          </button>
        ) : (
          <button type="button" aria-label={t('preview.reload')} title={t('preview.reload')}
            style={iconButtonStyle} disabled={disabled} onClick={onReload}>
            <ReloadIcon width={16} height={16} aria-hidden />
          </button>
        )}
      </form>
      {ready && onPickToggle && (
        <>
          <span aria-hidden style={{ width: 1, height: 20, background: 'rgba(127,127,127,.24)', marginInline: 3 }} />
          <PickToggle locale={locale} picking={picking} available={canPick}
            disabled={disabled} onToggle={onPickToggle} />
        </>
      )}
      <button type="button" data-vibe-history="1" style={iconButtonStyle}
        aria-label={t('preview.history')} title={t('preview.history')}
        onClick={() => setActiveTab('annotations')}>
        <CounterClockwiseClockIcon width={18} height={18} aria-hidden />
        {queued > 0 && <span data-vibe-annotation-count={queued} style={{
          position: 'absolute', top: -3, right: -3, paddingInline: 4, borderRadius: 10,
          background: '#3266ee', color: 'white', fontSize: 10,
        }}>{queued}</span>}
      </button>
      {ready && snapshot?.stale && (
        <button type="button" data-vibe-stale="1" title={t('preview.stale.hint')}
          disabled={disabled} onClick={onReload} style={staleChipStyle}>{t('preview.stale.badge')}</button>
      )}
      <div ref={menuRef} style={{ position: 'relative', flex: '0 0 auto' }}>
        <button
          type="button"
          data-vibe-more-toggle="1"
          title={t('preview.more')}
          aria-label={t('preview.more')}
          aria-expanded={menuOpen}
          aria-controls="vibe-preview-more"
          style={iconButtonStyle}
          onClick={() => { setDetailsOpen(false); setMenuOpen((value) => !value) }}
        >
          <DotsHorizontalIcon width={19} height={19} aria-hidden />
        </button>
        {menuOpen ? (
          <div
            id="vibe-preview-more"
            role="menu"
            aria-label={t('preview.more')}
            data-vibe-more-menu="1"
            style={popoverStyle}
          >
            {onInlineChange && <button type="button" role="menuitemcheckbox"
              aria-checked={inline} data-vibe-inline="1" style={menuItemStyle}
              onClick={() => { onInlineChange(); closeMenu() }}>
              {inline ? '✓ ' : ''}{t('preview.inline')}
            </button>}
            {(['api', 'settings'] as const).map((tab) => (
              <button key={tab} type="button" role="menuitem" style={menuItemStyle}
                onClick={() => { closeMenu(); setActiveTab(tab) }}>
                {t(tab === 'api' ? 'tab.api' : 'tab.settings')}
              </button>
            ))}
            {tools && <div onClick={closeMenu}>{tools}</div>}
            <div style={dividerStyle} />
            <span style={menuLabelStyle}>
              {t('preview.more.viewport')}
              {snapshot?.viewport
                ? ` · ${presetLabel(snapshot.viewport)}`
                : ''}
            </span>
            <div style={presetRowStyle}>
              {VIEWPORT_PRESETS.map((preset) => (
                <button
                  key={presetLabel(preset)}
                  type="button"
                  role="menuitem"
                  style={presetStyle}
                  disabled={!ready || disabled}
                  onClick={() => {
                    onViewportChange(preset)
                    closeMenu()
                  }}
                >
                  {presetLabel(preset)}
                </button>
              ))}
              <button
                type="button"
                role="menuitem"
                style={presetStyle}
                disabled={!ready || disabled || adaptiveSize === null}
                title={
                  adaptiveSize === null
                    ? t('preview.more.adaptive')
                    : presetLabel(adaptiveSize)
                }
                onClick={() => {
                  if (adaptiveSize !== null) onViewportChange(adaptiveSize)
                  closeMenu()
                }}
              >
                {t('preview.more.adaptive')}
              </button>
            </div>

            <div style={dividerStyle} />

            <button
              type="button"
              role="menuitem"
              style={menuItemStyle}
              disabled={!canOpenExternal || disabled}
              title={canOpenExternal ? currentUrl : t('preview.openExternal.localOnly')}
              onClick={() => {
                onOpenExternal()
                closeMenu()
              }}
            >
              {t('preview.openExternal')}
            </button>
            <button
              type="button"
              role="menuitem"
              style={menuItemStyle}
              disabled={!ready || disabled}
              onClick={() => {
                onStop()
                closeMenu()
              }}
            >
              {busy === 'stop' ? t('preview.stop.busy') : t('preview.stop')}
            </button>
            {failed ? (
              <button
                type="button"
                role="menuitem"
                style={menuItemStyle}
                disabled={disabled}
                onClick={() => {
                  onSubmit()
                  closeMenu()
                }}
              >
                {busy === 'start' ? t('preview.restart.busy') : t('preview.restart')}
              </button>
            ) : null}

            {targetOptions.length > 1 ? (
              <>
                <div style={dividerStyle} />
                <label style={menuLabelStyle} htmlFor="vibe-preview-target">
                  {t('preview.more.target')}
                </label>
                <select
                  id="vibe-preview-target"
                  value={kind}
                  disabled={ready || disabled}
                  style={menuItemStyle}
                  onChange={(event) => {
                    const match = targetOptions.find(
                      (target) => target.kind === event.target.value,
                    )
                    if (match) onKindChange(match.kind)
                    closeMenu()
                  }}
                >
                  {targetOptions.map((target) => (
                    <option key={target.kind} value={target.kind}>
                      {t(`preview.target.${target.kind}`) ===
                      `preview.target.${target.kind}`
                        ? target.kind
                        : t(`preview.target.${target.kind}`)}
                    </option>
                  ))}
                </select>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      {detailsOpen ? (
        <div
          ref={detailsRef}
          id="vibe-preview-details"
          role="group"
          aria-label={t('preview.details.title')}
          data-vibe-status-details="1"
          style={detailsPopoverStyle}
        >
          <strong>{stateLabel}{ready ? ' · ' + snapshot?.fps + ' fps' : ''}</strong>
          <div style={detailRowStyle}>
            <span style={menuLabelStyle}>{t('preview.details.mode')}</span>
            <span style={detailValueStyle}>{modeLabel}</span>
          </div>
          <div style={detailRowStyle}>
            <span style={menuLabelStyle}>{t('preview.details.frames')}</span>
            <span style={detailValueStyle}>{stats?.frames ?? 0}</span>
          </div>
          <div style={detailRowStyle}>
            <span style={menuLabelStyle}>{t('preview.details.seq')}</span>
            <span style={detailValueStyle}>#{stats?.lastSeq ?? 0}</span>
          </div>
          {snapshot?.lastError ? (
            <div style={detailRowStyle}>
              <span style={menuLabelStyle}>{t('preview.details.error')}</span>
              <span style={detailValueStyle} title={snapshot.lastError.message}>
                {snapshot.lastError.message}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
