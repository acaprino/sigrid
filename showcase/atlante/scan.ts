// A repeatable, entirely local scan. Every count, marker, table row and CSV record comes from the same cells.
export type Point = { x: number; y: number }
export const origin = { x: 1000, y: 1000 }
export const unitsPerKm = 180
export const cellMs = 150
export const districts = [
  { value: 'centre', label: 'Barcellona', detail: 'Spagna', ...origin },
  { value: 'gracia', label: 'Gràcia', x: 783, y: 689 },
  { value: 'eixample', label: 'Eixample', x: 835, y: 883 },
  { value: 'sagrada', label: 'Sagrada Família', x: 1090, y: 712 },
  { value: 'born', label: 'El Born', x: 1166, y: 1060 },
  { value: 'raval', label: 'El Raval', x: 946, y: 1140 },
  { value: 'gothic', label: 'Barri Gòtic', x: 1055, y: 1107 },
  { value: 'poble', label: 'El Poblenou', x: 1422, y: 855 },
  { value: 'sants', label: 'Sants', x: 463, y: 1048 },
]
export const categories = [
  { value: 'Caffetterie', label: 'Caffetterie', icon: 'coffee', prefix: 'Cafè' },
  { value: 'Ristoranti', label: 'Ristoranti', icon: 'cutlery', prefix: 'Cuina' },
  { value: 'Hotel', label: 'Hotel', icon: 'bed', prefix: 'Hotel' },
  { value: 'Librerie', label: 'Librerie', icon: 'library', prefix: 'Llibreria' },
  { value: 'Palestre', label: 'Palestre', icon: 'workout', prefix: 'Gimnàs' },
] as const

export type Query = {
  centre: Point
  category: string
  title: string
  radius: number
  side: number
  emailOnly: boolean
  websiteOnly: boolean
}
export function sameArea(a: Query, b: Query) {
  return a.centre.x === b.centre.x && a.centre.y === b.centre.y && a.category === b.category &&
    a.radius === b.radius && a.side === b.side && a.emailOnly === b.emailOnly && a.websiteOnly === b.websiteOnly
}

export const initial: Query = {
  centre: origin, category: 'Caffetterie', title: 'Caffè a Barcellona',
  radius: 1, side: 6, emailOnly: false, websiteOnly: false,
}

export const position = (point: Point) => ({
  lat: (41.38702 - (point.y - origin.y) / (unitsPerKm * 111)).toFixed(5),
  lon: (2.17005 + (point.x - origin.x) / (unitsPerKm * 83.5)).toFixed(5),
})

export function nearby(point: Point) {
  const dist = (p: Point) => Math.hypot(p.x - point.x, p.y - point.y)
  return districts.reduce((best, d) => dist(d) < dist(best) ? d : best, districts[0]!)
}

const names = ['Núvol', 'Brisa', 'Mosaic', 'Bosc', 'Sal', 'Finestra', 'Taller', 'Vela', 'Vora', 'Mercat', 'Jardí', 'Lluna', 'Rosa', 'Petra', 'Mont', 'Pati', 'Blau', 'Marea', 'Vila', 'Tramuntana', 'Onada', 'Delta', 'Bruc', 'Plana', 'Mar', 'Sol', 'Mirall', 'Alba', 'Or', 'Roc', 'Port']
const street = ['Balmes', 'Aragó', 'Casp', 'Mallorca', 'Bailèn', 'Gran Via', 'Pau Claris', 'Provença', 'Girona', 'Tallers', 'Muntaner', 'Diputació', 'Comtal', 'Urgell', 'Pelai', 'València', 'Rosselló', 'Bruc', 'Ponent', 'Vila', 'Corts', 'Llobregat', 'Marina']

export function samples(query: Query) {
  const { centre, category, radius, side } = query
  const prefix = categories.find(c => c.value === category)!.prefix
  const half = radius * unitsPerKm
  const cellSize = 2 * half / side
  let seed = Math.round(centre.x * 17 + centre.y * 83 + half + side + category.charCodeAt(0) * 167)
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  let serial = 0
  return Array.from({ length: side * side }, (_, i) => {
    const row = Math.floor(i / side)
    const col = i % side
    const density = 1.2 - Math.hypot(row + 0.5 - side / 2, col + 0.5 - side / 2) / side
    const count = Math.round((random() * 12 + 1) * density * (radius * 6 / side) ** 1.4)
    return Array.from({ length: count }, () => {
      const n = serial++
      const x = centre.x - half + (col + 0.08 + random() * 0.84) * cellSize
      const y = centre.y - half + (row + 0.08 + random() * 0.84) * cellSize
      const slug = 'atlante-' + (n + 1) + '.example'
      return {
        x, y, id: n, cell: i + 1,
        name: [prefix, names[n % names.length], street[Math.floor(n / names.length) % street.length]].join(' '),
        email: random() < 0.57 ? 'info@' + slug : '',
        site: random() < 0.81 ? 'https://' + slug : '',
      }
    }).filter(row => (!query.emailOnly || row.email) && (!query.websiteOnly || row.site))
  })
}
export type Result = ReturnType<typeof samples>[number][number]
export type Scan = { id: string; query: Query; time: string }

export const examples: Scan[] = [
  { id: 'coffee', query: initial, time: '14:32:18' },
  { id: 'dining', query: { ...initial, centre: districts[2]!, category: 'Ristoranti', title: 'Ristoranti Eixample', radius: 0.75 }, time: '12:24:09' },
  { id: 'hotels', query: { ...initial, centre: districts[1]!, category: 'Hotel', title: 'Hotel a Gràcia', side: 4, radius: 0.5 }, time: '09:48:31' },
]

export function exportCsv(rows: Result[], scan: Scan) {
  const lines = rows.map(r => [r.name, scan.query.category, r.email, r.site, r.cell, position(r).lat, position(r).lon])
  const csv = [['Nome', 'Categoria', 'Email', 'Sito', 'Cella', 'Latitudine', 'Longitudine'], ...lines]
    .map(line => line.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'atlante-' + scan.query.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
