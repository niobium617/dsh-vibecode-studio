/**
 * Comment bubble for a picked element (T031).
 *
 * The picked element's box is in viewport pixels; the preview draws the frame
 * into a letterboxed box inside the stage, so the bubble is anchored by scaling
 * the box into the stage and clamping it there. Saving only adds the annotation
 * to the queue; "Send to chat" (U02) additionally saves the annotation to the
 * history and opens the composer handoff, but never submits the message.
 */
import { Cross2Icon } from '@radix-ui/react-icons'
import { elementTitle } from './handoff'
import * as React from 'react'
import type { ElementBox, ElementContext } from '../../contracts/inspect'
import { createTranslator, type Locale } from '../i18n'

/** Fixed footprint used for clamping; the CSS width matches it. */
export const BUBBLE_WIDTH = 284
export const BUBBLE_HEIGHT = 188
export const BUBBLE_GAP = 6
export const BUBBLE_MARGIN = 4
/** Keeps a single comment comfortably inside the 4 KB annotation budget. */
export const ANNOTATION_COMMENT_MAX_CHARS = 2_000

export interface BubbleFrame {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

export interface BubbleGeometry {
  readonly box: ElementBox
  readonly viewport: { readonly width: number; readonly height: number }
  /** The drawn frame's offset and size inside the preview stage. */
  readonly frame: BubbleFrame
}

export interface BubblePlacement {
  readonly left: number
  readonly top: number
  readonly side: 'above' | 'below' | 'left'
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min
  return Math.min(max, Math.max(min, value))
}

// Right-aligned actions often repeat vertically. Leave their column visible.
export function placeBubble({ box, viewport, frame }: BubbleGeometry): BubblePlacement {
  const viewportWidth = viewport.width > 0 ? viewport.width : 1
  const viewportHeight = viewport.height > 0 ? viewport.height : 1
  const scaleX = frame.width / viewportWidth
  const scaleY = frame.height / viewportHeight

  const elementLeft = frame.left + box.x * scaleX
  const elementTop = frame.top + box.y * scaleY
  const elementBottom = frame.top + (box.y + box.height) * scaleY

  const minLeft = frame.left + BUBBLE_MARGIN
  const maxLeft = frame.left + frame.width - BUBBLE_WIDTH - BUBBLE_MARGIN
  const minTop = frame.top + BUBBLE_MARGIN
  const maxTop = frame.top + frame.height - BUBBLE_HEIGHT - BUBBLE_MARGIN

  const left = elementLeft - BUBBLE_WIDTH - 2 * BUBBLE_GAP
  if (elementLeft >= frame.left + frame.width * 2 / 3 && left >= minLeft) {
    return {
      left: Math.round(left),
      top: Math.round(clamp((elementTop + elementBottom - BUBBLE_HEIGHT) / 2, minTop, maxTop)),
      side: 'left',
    }
  }

  const below = elementBottom + BUBBLE_GAP
  const above = elementTop - BUBBLE_HEIGHT - BUBBLE_GAP
  const useAbove = below > maxTop && above >= minTop

  return {
    left: Math.round(clamp(elementLeft, minLeft, maxLeft)),
    top: Math.round(clamp(useAbove ? above : below, minTop, maxTop)),
    side: useAbove ? 'above' : 'below',
  }
}

const bubbleStyle: React.CSSProperties = {
  position: 'absolute',
  zIndex: 6,
  display: 'grid',
  gap: 6,
  gridTemplateColumns: 'minmax(0, 1fr)',
  width: BUBBLE_WIDTH,
  maxWidth: 'calc(100% - 8px)',
  maxHeight: 'calc(100% - 8px)',
  overflow: 'auto',
  boxSizing: 'border-box',
  padding: 12,
  border: '1px solid var(--dsw-border-color, rgba(127, 127, 127, 0.4))',
  borderRadius: 14,
  background: 'var(--dsw-surface-color, Canvas)',
  color: 'var(--dsw-text-primary, CanvasText)',
  boxShadow: '0 8px 30px rgba(20, 34, 64, .16)',
  font: '12px/1.5 system-ui, sans-serif',
}

const anchorStyle: React.CSSProperties = {
  fontSize: 13,
  flex: 1,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  resize: 'vertical',
  minHeight: 54,
  padding: '4px 6px',
  border: '1px solid var(--dsw-border-color, rgba(127, 127, 127, 0.4))',
  borderRadius: 4,
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
}

const actionsStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
  justifyContent: 'flex-end',
}

const actionBaseStyle: React.CSSProperties = {
  padding: '6px 11px',
  borderRadius: 8,
  border: '1px solid var(--dsw-border-color, rgba(127, 127, 127, 0.4))',
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
  font: 'inherit',
  whiteSpace: 'nowrap',
  textAlign: 'center',
}

/** "Send to chat" is the shortcut the review asked for, so it is the accent. */
const sendStyle: React.CSSProperties = {
  ...actionBaseStyle,
  borderColor: 'var(--dsw-accent-color, #3b82f6)',
  background: '#3266ed', color: 'white',
}

const hintBaseStyle: React.CSSProperties = {
  margin: 0,
  font: '10px/1.4 system-ui, sans-serif',
  opacity: 0.7,
}

const warnStyle: React.CSSProperties = {
  ...hintBaseStyle,
  opacity: 1,
  color: 'var(--dsw-danger-color, #d14343)',
}

export interface AnnotationBubbleProps {
  readonly locale?: Locale
  readonly element: ElementContext
  readonly placement: BubblePlacement
  /** Receives the trimmed comment; the caller adds it to the queue. */
  onSave(comment: string): void
  /**
   * Receives the trimmed comment and sends it straight to the conversation;
   * the caller still saves it to the history first (U02).
   */
  onSend(comment: string): void
  onCancel(): void
}

type SubmitMode = 'save' | 'send'

/**
 * The comment editor shown next to the picked element. The flow is pick → type
 * → save/send: save queues the draft, send also hands it to the composer. The
 * textarea takes focus and only the send button is styled as an action.
 */
export function AnnotationBubble({
  locale,
  element,
  placement,
  onSave,
  onSend,
  onCancel,
}: AnnotationBubbleProps): React.ReactElement {
  const t = React.useMemo(() => createTranslator(locale ?? 'en'), [locale])
  const [comment, setComment] = React.useState('')
  const [warned, setWarned] = React.useState(false)
  const commentText = comment.trim()

  const submit = (mode: SubmitMode): void => {
    if (commentText.length === 0) {
      setWarned(true)
      return
    }
    if (mode === 'send') onSend(commentText)
    else onSave(commentText)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      onCancel()
      return
    }
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      // Ctrl/Cmd+Enter keeps the old shortcut: queue the draft, never send it.
      submit('save')
    }
  }

  return (
    <div
      data-vibe-annotation-bubble="1"
      data-side={placement.side}
      role="group"
      aria-label={t('annotation.bubble.title')}
      style={{ ...bubbleStyle, left: placement.left, top: placement.top }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <strong style={anchorStyle} title={element.selector}>{elementTitle(element)}</strong>
        <button type="button" data-vibe-annotation-cancel="1" aria-label={t('annotation.bubble.cancel')}
          style={{ ...actionBaseStyle, border: 0, padding: 3 }} onClick={onCancel}>
          <Cross2Icon aria-hidden />
        </button>
      </div>
      <textarea
        data-vibe-annotation-input="1"
        aria-label={t('annotation.bubble.placeholder')}
        placeholder={t('annotation.bubble.placeholder')}
        value={comment}
        maxLength={ANNOTATION_COMMENT_MAX_CHARS}
        rows={3}
        autoFocus
        style={inputStyle}
        onChange={(event) => {
          setComment(event.target.value)
          if (warned) setWarned(false)
        }}
        onKeyDown={onKeyDown}
      />
      <div style={actionsStyle}>
        <button
          type="button"
          data-vibe-annotation-save="1"
          style={actionBaseStyle}
          onClick={() => submit('save')}
        >
          {t('annotation.bubble.save')}
        </button>
        <button
          type="button"
          data-vibe-bubble-send="1"
          style={sendStyle}
          onClick={() => submit('send')}
        >
          {t('annotation.bubble.send')}
        </button>
      </div>
      <p
        data-vibe-annotation-hint={warned ? 'warn' : 'hint'}
        role={warned ? 'status' : undefined}
        style={warned ? warnStyle : hintBaseStyle}
      >
        {warned ? t('annotation.bubble.empty') :
          t(element.unique ? 'annotation.bubble.hint' : 'annotation.bubble.ambiguous')}
      </p>
    </div>
  )
}
