export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Starting Reticulum daemon': 0,
  'Reticulum Network': 1,
  'Reticulum is running and accepting connections': 2,
  'Reticulum TCP interface is not ready': 3,

  // interfaces.ts
  'TCP Interface': 4,
  'TCP interface for connecting other Reticulum nodes to this instance': 5,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
