// The types of bin/page-audit.mjs, for a Playwright test of an app written in TypeScript.

/** A rule of the audit of a page as drawn. */
export type AuditRule = 'type-size' | 'type-leading' | 'type-weight' | 'spacing' | 'row-padding' | 'radius' | 'inline-style' | 'contrast' | 'clipped-text' | 'target-size' | 'overlap' | 'overflow' | 'clipped-content' | 'one-primary' | 'surface-order' | 'group-align' | 'reduced-motion' | 'place-blank' | 'place-late' | 'place-shift' | 'place-kept'

/** What the audit found: the rule, where (the element, what it says, the part around it), the value, what to do. */
export type AuditFinding = {
  rule: AuditRule
  where: string
  text: string
  message: string
  /** A shortfall of the toolkit's own part, which an app cannot mend: found, and counted apart. */
  known?: true
}

export type AuditOptions = {
  /** A rule set to `'off'` is not measured. */
  rules?: Partial<Record<AuditRule, 'off' | 'warning' | 'error'>>
  /** What a selector matches is passed over, for one rule or (with no `rule`) for all. */
  ignore?: readonly { selector: string; rule?: AuditRule; reason?: string }[]
  /** The view is a finger's: `target-size` is measured. */
  touch?: boolean
}

export type AuditReport = { findings: AuditFinding[]; elements: number; checked: AuditRule[]; notChecked: string[]; theme?: string }

/** The rules of the audit, in the order they are reported, and what each one asks. */
export declare const RULES: Readonly<Record<AuditRule, string>>

/**
 * Audits the document it runs in. It closes over nothing, so a Playwright test sends it to the page as it is:
 * `await page.evaluate(auditPage, { touch: true })`.
 */
export declare function auditPage(options?: AuditOptions): AuditReport

export type PlacesAuditOptions = {
  /** A rule set to `'off'` is not measured. */
  rules?: Partial<Record<AuditRule, 'off' | 'warning' | 'error'>>
  /** How many other places are opened, at most. Default 3. */
  limit?: number
  /** How long each place is watched after the press, in milliseconds. Default 800. */
  settle?: number
}

export type PlacesAuditReport = { findings: AuditFinding[]; places: number; checked: AuditRule[]; notChecked: string[] }

/**
 * Moves between the places of the app it runs in and measures each change (R15): an empty frame, a structure that
 * arrives late, a shift when the data land, a place seen before that is built again. It closes over nothing:
 * `await page.evaluate(auditPlaces, { limit: 3 })`.
 */
export declare function auditPlaces(options?: PlacesAuditOptions): Promise<PlacesAuditReport>
