// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { resetShellStore } from '../../../src/client/shell/store'
import { StudioShell } from '../../../src/client/shell/StudioShell'

beforeEach(() => {
  resetShellStore()
})

afterEach(() => {
  cleanup()
})

/**
 * The preview page has its own drawer tablist (U01), so shell assertions scope
 * to the shell's tablist instead of every `role=tab` on the page.
 */
function shellTabs(): HTMLElement[] {
  return within(screen.getByRole('tablist', { name: 'Vibe Studio' })).getAllByRole('tab')
}

function tabNames(): (string | null)[] {
  return shellTabs().map((tab) => tab.textContent)
}

describe('StudioShell', () => {
  it('renders a focused preview and no repeated header', () => {
    render(<StudioShell locale="en" />)

    // DSH labels the pane itself; an in-pane title/subtitle would repeat it.
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.queryByText('Preview, inspect and annotate the running app')).toBeNull()
    expect(screen.queryByRole('tablist')).toBeNull()
    expect(screen.getByRole('region').id).toBe('vibe-studio-panel-preview')
    expect(screen.getByLabelText('Preview URL')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start' })).toBeTruthy()
  })

  it('switches internal pages and updates the panel', () => {
    render(<StudioShell locale="en" />)

    fireEvent.click(screen.getByRole('button', { name: 'More' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Settings' }))
    expect(tabNames()).toEqual(['Preview', 'Annotations', 'API', 'Settings'])
    expect(screen.getByRole('tabpanel').id).toBe('vibe-studio-panel-settings')
    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }))
    expect(screen.getByLabelText('Preview URL')).toBeTruthy()
  })

  it('keeps the selected page after the pane unmounts and remounts', () => {
    const first = render(<StudioShell locale="en" />)
    fireEvent.click(screen.getByRole('button', { name: 'Annotations and history' }))
    first.unmount()

    render(<StudioShell locale="en" />)

    expect(
      screen.getByRole('tab', { name: 'Annotations' }).getAttribute('aria-selected'),
    ).toBe('true')
    expect(screen.getByRole('tabpanel').id).toBe('vibe-studio-panel-annotations')
  })

  it('renders translated labels for zh-CN', () => {
    render(<StudioShell locale="zh-CN" />)

    expect(screen.queryByText('预览、检查并标注正在运行的应用')).toBeNull()
    expect(screen.getByRole('button', { name: '批注与历史' })).toBeTruthy()
    expect(screen.getByLabelText('预览地址')).toBeTruthy()
  })
})
