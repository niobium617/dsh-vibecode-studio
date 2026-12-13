// Session-scoped draft insertion only. Never replace a draft or submit a turn.
import { renderElementQuote } from '../../contracts/annotation'
import type { ElementContext } from '../../contracts/inspect'
import * as React from 'react'
import type { AnnotationSender } from './AnnotationQueue'
import { createTranslator, type Locale } from '../i18n'

/**
 * The public `InputActions` face used here (S2 §3.3). `submit`/`send` are not
 * part of it on purpose: nothing in this module can send a message.
 */
export interface ComposerInputActions {
  captureInsertion(): unknown
  insertText(text: string, span: unknown): boolean
  insertQuote?(text: string, summary: {
    label: string
    title: string
    body: string
    detail?: string
  }): boolean
}

export interface ComposerHandoffSnapshot {
  readonly attached: boolean
  readonly sessionId: string | null
  readonly draft: string
  readonly phase: string
}

export type HandoffPlacement = 'composer' | 'clipboard'

export interface HandoffOutcome {
  readonly placement: HandoffPlacement
  /** Session whose composer received the text; null for the clipboard. */
  readonly sessionId: string | null
}

interface ComposerAttachment {
  readonly sessionId: string
  readonly actions: ComposerInputActions
  /** Mirrors `useInput().draft`; only used to pick the separator and fall back. */
  draft: string
  phase: string
}

const attachments = new Map<string, ComposerAttachment>()
let activeSessionId: string | null = null
let cached: ComposerHandoffSnapshot = {
  attached: false,
  sessionId: null,
  draft: '',
  phase: 'unknown',
}
const listeners = new Set<() => void>()

function isInputActions(value: unknown): value is ComposerInputActions {
  if (value === null || typeof value !== 'object') return false
  const candidate = value as Partial<ComposerInputActions>
  return (
    typeof candidate.captureInsertion === 'function' &&
    typeof candidate.insertText === 'function'
  )
}

function shapeInput(value: unknown): { draft: string; phase: string } {
  const record =
    value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    draft: typeof record.draft === 'string' ? record.draft : '',
    phase: typeof record.phase === 'string' ? record.phase : 'unknown',
  }
}

function activeAttachment(): ComposerAttachment | null {
  return activeSessionId === null ? null : attachments.get(activeSessionId) ?? null
}

/** Stable until the next visible change, as `useSyncExternalStore` requires. */
export function composerHandoffSnapshot(): ComposerHandoffSnapshot {
  return cached
}

export function subscribeComposerHandoff(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function publish(): void {
  const active = activeAttachment()
  const next: ComposerHandoffSnapshot =
    active === null
      ? { attached: false, sessionId: null, draft: '', phase: 'unknown' }
      : {
          attached: true,
          sessionId: active.sessionId,
          draft: active.draft,
          phase: active.phase,
        }
  if (
    next.attached === cached.attached &&
    next.sessionId === cached.sessionId &&
    next.draft === cached.draft &&
    next.phase === cached.phase
  ) {
    return
  }
  cached = next
  for (const listener of [...listeners]) listener()
}

/**
 * Binds one session's composer. The latest attach wins, which is what the
 * visible conversation slot does when the user switches chats (S2 §4). A
 * repeated attach for the same session keeps its draft/phase copies.
 */
export function attachComposerHandoff(
  sessionId: string,
  actions: ComposerInputActions,
): boolean {
  if (sessionId.length === 0 || !isInputActions(actions)) return false
  const existing = attachments.get(sessionId)
  attachments.set(sessionId, {
    sessionId,
    actions,
    draft: existing?.draft ?? '',
    phase: existing?.phase ?? 'unknown',
  })
  activeSessionId = sessionId
  publish()
  return true
}

/**
 * Unbinds a session. `actions` guards against a stale unmount (the old slot
 * unmounting after the new session already attached) clearing the live one.
 */
export function detachComposerHandoff(
  sessionId: string,
  actions?: ComposerInputActions,
): boolean {
  const entry = attachments.get(sessionId)
  if (entry === undefined) return false
  if (actions !== undefined && entry.actions !== actions) return false
  attachments.delete(sessionId)
  if (activeSessionId === sessionId) {
    const remaining = [...attachments.keys()]
    activeSessionId = remaining.length > 0 ? remaining[remaining.length - 1]! : null
  }
  publish()
  return true
}

/** Mirrors the composer's own input state for the separator and fallbacks. */
export function setComposerHandoffInput(sessionId: string, input: unknown): void {
  const entry = attachments.get(sessionId)
  if (entry === undefined) return
  const next = shapeInput(input)
  entry.draft = next.draft
  entry.phase = next.phase
  publish()
}

/** Tests and a future teardown use this; the slot lifecycle does not call it. */
export function resetComposerHandoff(): void {
  attachments.clear()
  activeSessionId = null
  publish()
}

export function activeComposerSession(): string | null {
  return activeAttachment()?.sessionId ?? null
}

async function copyTextToClipboard(text: string): Promise<void> {
  const clipboard = typeof navigator === 'undefined' ? null : navigator.clipboard
  if (clipboard == null || typeof clipboard.writeText !== 'function') {
    throw new Error('clipboard unavailable')
  }
  await clipboard.writeText(text)
}

function resolveComposer(sessionId?: string): ComposerAttachment | null {
  if (sessionId !== undefined) return attachments.get(sessionId) ?? null
  return attachments.size === 1 ? activeAttachment() : null
}

function caret(actions: ComposerInputActions): unknown {
  const span = actions.captureInsertion()
  if (span && typeof span === 'object' && 'start' in span && 'end' in span &&
      span.start !== span.end) throw new Error('draft selection is not empty')
  return span
}

export function elementTitle(element: ElementContext): string {
  const name = element.name.trim() || element.text.trim() || element.tag
  return (element.rowLabel && !name.includes(element.rowLabel) ? element.rowLabel + ' / ' + name : name)
    .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069\s]+/gu, ' ').slice(0, 80)
}

/** Only a fresh user pick may call this. A refused quote leaves the inline editor available. */
export function quotePickedElement(
  element: ElementContext, locale: Locale, sessionId?: string,
): boolean {
  const entry = resolveComposer(sessionId)
  if (!element.unique || !entry || entry.phase !== 'plain') return false
  const { actions } = entry
  if (!actions.insertQuote) return false
  const t = createTranslator(locale)
  const title = elementTitle(element)
  const summary = {
    label: t(element.role === 'button' || element.tag === 'button'
      ? 'preview.quote.button' : 'preview.quote.element'),
    title,
    body: title,
    detail: element.source?.file.split(/[\\/]/).pop() ?? element.tag,
  }
  try {
    const span = caret(actions)
    // DSH serializes the chip as Markdown. Keep both adjacent user instructions
    // outside its blockquote, including the instruction typed immediately after.
    if (entry.draft && !entry.draft.endsWith('\n') && !actions.insertText('\n', span)) return false
    if (!actions.insertQuote(renderElementQuote(element), summary)) return false
  } catch {
    return false
  }
  try {
    // A final space keeps the retained caret past both line breaks in DSH's editor.
    actions.insertText('\n\n ', caret(actions))
  } catch {
    // Already inserted. Never duplicate it through the fallback editor.
  }
  return true
}

export async function handoffAnnotationText(
  text: string, sessionId?: string,
): Promise<HandoffOutcome> {
  if (!text.trim()) throw new Error('nothing to hand off')
  const entry = resolveComposer(sessionId)
  if (!entry) {
    if (attachments.size > 0) throw new Error('no matching conversation')
    await copyTextToClipboard(text)
    return { placement: 'clipboard', sessionId: null }
  }
  if (entry.phase !== 'plain' && entry.phase !== 'unknown') throw new Error('composer busy')
  const payload = (entry.draft.trim() ? '\n\n' : '') + text
  if (!entry.actions.insertText(payload, caret(entry.actions))) {
    throw new Error('composer refused the draft')
  }
  return { placement: 'composer', sessionId: entry.sessionId }
}

export function createComposerHandoffSender(locale: Locale = 'en', sessionId?: string): AnnotationSender {
  const t = createTranslator(locale)
  return async (annotation, text) => {
    if (annotation.sessionId && sessionId && annotation.sessionId !== sessionId) {
      throw new Error('annotation belongs to another conversation')
    }
    const outcome = await handoffAnnotationText(text, sessionId ?? annotation.sessionId)
    return t(outcome.placement === 'composer' ? 'annotation.item.inserted' : 'annotation.item.sent')
  }
}

export interface ComposerHandoffSlotProps {
  readonly sessionId?: string | null
  readonly inputActions?: unknown
  readonly useInput?: (selector: (state: unknown) => unknown) => unknown
}

const noInput = (): unknown => null

/**
 * Null-rendering slot in `conversation.input.left` (S2 §3.2): it only forwards
 * the public props to the bridge. `useInput` is read through a stable hook so
 * the hook order never changes if an older host omits it.
 */
export function ComposerHandoffSlot(props: ComposerHandoffSlotProps): null {
  const useInput = typeof props.useInput === 'function' ? props.useInput : noInput
  const input = useInput((state: unknown) => state)
  const sessionId =
    typeof props.sessionId === 'string' && props.sessionId.length > 0 ? props.sessionId : null
  const actions = props.inputActions

  React.useEffect(() => {
    if (sessionId === null || !isInputActions(actions)) return
    attachComposerHandoff(sessionId, actions)
    return () => {
      detachComposerHandoff(sessionId, actions)
    }
  }, [sessionId, actions])

  React.useEffect(() => {
    if (sessionId !== null) setComposerHandoffInput(sessionId, input)
  }, [sessionId, input])

  return null
}
