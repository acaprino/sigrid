// Resolve interactive study screens in sequence so later screens and decision trails react to earlier actions.
export type StudyInput = {
  picked?: number
  checked?: number[]
  draft?: string
  level?: number
  allowed?: boolean
  committed?: boolean
}

export type Answer = { value: string; detail?: string; picked: number }
export type Cell = string | ((answers: Answer[]) => string)

export type Kind =
  | 'agenda'
  | 'bars'
  | 'check'
  | 'choice'
  | 'code'
  | 'collection'
  | 'cover'
  | 'editor'
  | 'ledger'
  | 'list'
  | 'pass'
  | 'paywall'
  | 'permission'
  | 'photo'
  | 'reader'
  | 'route'

export type StepLawNote = {
  readonly law: string
  readonly detail: string
}

export type StepSliderSpec = {
  readonly label: string
  readonly min: number
  readonly max: number
  readonly unit: string
  readonly initial: number
}

export type SpecimenTemplate = {
  kind: Kind
  /** The question depends on the preceding choice. Clear its answer when changing branches. */
  branch?: boolean
  title: Cell
  subtitle?: Cell
  rows: [Cell, Cell?][]
  initial?: StudyInput
  offers?: { terms: Cell; action: Cell; timeline?: Cell[] }[]
  cta?: Cell
  secondaryCta?: string
  secondaryPick?: number
  uxLaw?: StepLawNote
  slider?: StepSliderSpec
}

export type Specimen = {
  kind: Kind
  title: string
  subtitle?: string
  rows: [string, string?][]
  input: StudyInput
  timeline?: string[]
  cta?: string
  secondaryCta?: string
  secondaryPick?: number
  uxLaw?: StepLawNote
  slider?: StepSliderSpec
}

export type TrailEntry = {
  readonly stepIndex: number
  readonly title: string
  readonly summary: string
}

const warnedStepRefs = new Set<string>()

function readStepEntry(helper: string, step: number, answers: Answer[]): Answer | undefined {
  const entry = answers[step - 1]
  if (!entry && import.meta.env.DEV) {
    const key = `${helper}:${step}:${answers.length}`
    if (!warnedStepRefs.has(key)) {
      warnedStepRefs.add(key)
      console.warn(`[sigrid/ux-flows] ${helper}(${step}) referenced out-of-range step (resolved ${answers.length} prior steps).`)
    }
  }
  return entry
}

// Step numbers match the 1-based visible screen sequence.
export function answer(step: number, format: (value: string) => string = value => value): Cell {
  return (answers: Answer[]) => {
    const entry = readStepEntry('answer', step, answers)
    return format(entry ? entry.value : '')
  }
}

export function answerDetail(step: number, format: (value: string) => string = value => value): Cell {
  return (answers: Answer[]) => {
    const entry = readStepEntry('answerDetail', step, answers)
    return format(entry?.detail ?? entry?.value ?? '')
  }
}

export function byChoice(step: number, ...values: string[]): Cell {
  return (answers: Answer[]) => {
    const entry = readStepEntry('byChoice', step, answers)
    const picked = entry?.picked ?? 0
    return values[picked] ?? values[0] ?? ''
  }
}

export function resolvePlates(plates: readonly SpecimenTemplate[], inputs: Record<number, StudyInput> = {}): Specimen[] {
  const answers: Answer[] = []
  const read = (cell: Cell) => (typeof cell === 'string' ? cell : cell(answers))
  return plates.map(({ kind, title, subtitle, rows: source, initial, cta, secondaryCta, secondaryPick, offers, uxLaw, slider }, index) => {
    const rows = source.map(([label, detail]): [string, string?] =>
      detail === undefined ? [read(label)] : [read(label), read(detail)],
    )
    const input: StudyInput = { ...initial, ...inputs[index] }
    const maxIndex = Math.max(0, rows.length - 1)
    const picked = Math.min(Math.max(0, input.picked ?? 0), maxIndex)
    const activeRow = rows[picked] ?? rows[0] ?? ['']
    let value = activeRow[0] ?? ''
    const detail = activeRow[1]
    if (kind === 'editor') value = input.draft ?? value
    if (kind === 'check') value = (input.checked ?? []).map(i => rows[i]?.[0]).filter(Boolean).join(' + ')
    if (kind === 'permission') value = input.allowed === false ? 'Skipped for now' : input.allowed ? 'Allowed' : 'Pending'
    if (kind === 'photo') value = rows[1]?.[0] ?? value
    const resolvedTitle = read(title)
    const offer = offers?.[picked]
    const terms = offer?.terms ?? subtitle
    const resolvedSubtitle = terms !== undefined ? read(terms) : undefined
    const timeline = offer?.timeline?.map(read)
    const actionText = offer?.action ?? cta
    const action = actionText !== undefined ? read(actionText) : undefined
    answers.push({ picked, value, ...(detail !== undefined ? { detail } : {}) })
    return {
      kind,
      title: resolvedTitle,
      ...(resolvedSubtitle !== undefined ? { subtitle: resolvedSubtitle } : {}),
      rows,
      input: { ...input, picked },
      ...(timeline?.length ? { timeline } : {}),
      ...(action !== undefined ? { cta: action } : {}),
      ...(secondaryCta !== undefined && picked !== secondaryPick ? { secondaryCta } : {}),
      ...(secondaryPick !== undefined ? { secondaryPick } : {}),
      ...(uxLaw !== undefined ? { uxLaw } : {}),
      ...(slider !== undefined ? { slider } : {}),
    }
  })
}

/**
 * Record an answer on a step. Changing a choice clears the steps that depend on it, up to the first independent one,
 * and takes back a confirmation already given: the gallery and Sigrid Canvas share this rule.
 */
export function reviseInputs(current: Record<number, StudyInput>, index: number, input: StudyInput, templates?: readonly SpecimenTemplate[]) {
  const updated = { ...current, [index]: { ...current[index], ...input } }
  if (!templates || input.committed !== undefined) return updated
  const previous = current[index]?.picked ?? templates[index]?.initial?.picked ?? 0
  if (input.picked !== undefined && input.picked === previous) return current
  for (let i = index + 1; templates[i]?.branch; i++) delete updated[i]
  const last = templates.length - 1
  if (updated[last]?.committed) updated[last] = { ...updated[last], committed: false }
  return updated
}

export function decisionTrail(plates: readonly Specimen[], currentIndex: number): TrailEntry[] {
  const entries: TrailEntry[] = []
  for (let i = 0; i < currentIndex; i++) {
    const plate = plates[i]
    if (!plate) continue
    let summary = ''
    if (plate.kind === 'choice' || plate.kind === 'paywall' || plate.kind === 'list' || plate.kind === 'collection' || plate.kind === 'agenda') {
      summary = plate.rows[plate.input.picked ?? 0]?.[0] ?? ''
    } else if (plate.kind === 'check') {
      const count = plate.input.checked?.length ?? 0
      summary = count > 0 ? `${count} of ${plate.rows.length} checked` : 'None checked'
    } else if (plate.kind === 'editor') {
      const text = (plate.input.draft ?? plate.rows[0]?.[0] ?? '').trim()
      summary = text.length > 34 ? text.slice(0, 34) + '…' : text
    } else if (plate.kind === 'permission') {
      summary = plate.input.allowed === false ? 'Not now' : plate.input.allowed ? 'Enabled' : 'Pending'
    } else if (plate.kind === 'bars') {
      const row = plate.rows[plate.input.picked ?? 0]
      const base = row ? `${row[0]}: ${row[1] ?? ''}` : ''
      const level = plate.slider && plate.input.level !== undefined ? ` · ${plate.input.level} ${plate.slider.unit}` : ''
      summary = base + level
    } else if (plate.kind === 'photo') {
      const base = plate.rows[1]?.[0] ?? plate.title
      const level = plate.slider && plate.input.level !== undefined ? ` · ${plate.input.level} ${plate.slider.unit}` : ''
      summary = base + level
    } else if (plate.kind === 'ledger' || plate.kind === 'pass') {
      const first = plate.rows[0]
      summary = first ? [first[0], first[1]].filter(Boolean).join(' · ') : ''
    }
    if (summary) entries.push({ stepIndex: i, title: plate.title, summary })
  }
  return entries
}
