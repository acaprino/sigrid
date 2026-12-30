// The same demo the gallery opens. The browser suite can substitute the transport at the asset boundary.
import { ChatDocumentsDemo } from '../demos/chat-documents'
import { ArtCraftDemo } from '../demos/artcraft'

export default function ArtCraftBench() {
  return <><ArtCraftDemo animated /><ChatDocumentsDemo /></>
}
