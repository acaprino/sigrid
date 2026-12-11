// Resolve study screens in sequence so a later screen can read an earlier answer.
export type StudyInput = { picked?: number; checked?: number[]; draft?: string }
type Answer = { value: string; picked: number }
type Cell = string | ((answers: Answer[]) => string)
type Kind = 'agenda' | 'bars' | 'check' | 'choice' | 'code' | 'collection' | 'cover' | 'editor' | 'ledger' | 'list' | 'pass' | 'photo' | 'reader' | 'route'
export type SpecimenTemplate = { kind: Kind; title: string; rows: [Cell, Cell?][]; initial?: StudyInput }
export type Specimen = { kind: Kind; title: string; rows: [string, string?][]; input: StudyInput }

// Step numbers match the visible screen sequence.
export function answer(step: number, format: (value: string) => string = value => value) {
  return (answers: Answer[]) => format(answers[step - 1]!.value)
}

export function byChoice(step: number, ...values: string[]) {
  return (answers: Answer[]) => values[answers[step - 1]!.picked]!
}

export function resolvePlates(plates: SpecimenTemplate[], inputs: Record<number, StudyInput> = {}): Specimen[] {
  const answers: Answer[] = []
  const read = (cell: Cell) => typeof cell === 'string' ? cell : cell(answers)
  return plates.map(({ kind, title, rows: source, initial }, index) => {
    const rows = source.map(([label, detail]): [string, string?] => detail === undefined ? [read(label)] : [read(label), read(detail)])
    const input = inputs[index] ?? initial ?? {}
    const picked = input.picked ?? 0
    let value = rows[picked]![0]
    if (kind === 'editor') value = input.draft ?? value
    if (kind === 'check') value = (input.checked ?? []).map(i => rows[i]![0]).join(' + ')
    answers.push({ picked, value })
    return { kind, title, rows, input }
  })
}
