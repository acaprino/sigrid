// Sample paint cards for the showcase. Each row runs from the outer edge down to the pin.
import type { ColorFanCard } from '../../src/components'

export const PAINT_CARDS = [
  { label: 'Coral', shades: ['#ffdcbb', '#ffb578', '#ff925c', '#fc5847', '#df7169'] },
  { label: 'Apricot', shades: ['#ffce98', '#ffae65', '#ff8856', '#f65440', '#d66954'] },
  { label: 'Tangerine', shades: ['#ffc48d', '#ff9c54', '#ff7a44', '#e85431', '#ca6041'] },
  { label: 'Persimmon', shades: ['#ffb878', '#ff9446', '#f77730', '#e55c22', '#bf6336'] },
  { label: 'Marigold', shades: ['#ffb856', '#ff972c', '#f48218', '#da6b1b', '#b86a30'] },
  { label: 'Amber', shades: ['#ffb22e', '#ffa11b', '#ef8c14', '#cf7518', '#b0742e'] },
  { label: 'Honey', shades: ['#ffc14b', '#ffb418', '#f3a322', '#da9028', '#a97e35'] },
  { label: 'Sunflower', shades: ['#ffd41c', '#ffca0d', '#efb92f', '#ca9f37', '#998744'] },
  { label: 'Lemon', shades: ['#ffe536', '#f5db19', '#d3c13f', '#ada74a', '#818847'] },
  { label: 'Citron', shades: ['#e1e9a1', '#d1d94b', '#b8c257', '#97a553', '#758448'] },
  { label: 'Lime', shades: ['#c5e3a9', '#a3d478', '#7ab966', '#679b5c', '#597e50'] },
  { label: 'Fern', shades: ['#c0e8ac', '#8dda82', '#4bb269', '#399866', '#46795b'] },
  { label: 'Leaf', shades: ['#b2e88e', '#69d675', '#25b966', '#1d9867', '#357565'] },
  { label: 'Jade', shades: ['#78d672', '#44c869', '#11af75', '#128e79', '#237475'] },
  { label: 'Mint', shades: ['#8cdd93', '#53ca93', '#24b493', '#129d96', '#167c89'] },
  { label: 'Lagoon', shades: ['#79d7b6', '#35caba', '#0fb7b5', '#009bad', '#008999'] },
  { label: 'Turquoise', shades: ['#a4e7dc', '#35c3ce', '#00b2d3', '#009cca', '#117fa7'] },
  { label: 'Sky', shades: ['#aee4f5', '#58c2f0', '#0aa6e0', '#0087c9', '#2c72ac'] },
  { label: 'Azure', shades: ['#c4e7fa', '#7ac3f1', '#269bda', '#0079c7', '#5073af'] },
  { label: 'Blue', shades: ['#d3e6f4', '#91bfe6', '#508bc9', '#2865b3', '#5068a0'] },
] as const satisfies readonly ColorFanCard[]
