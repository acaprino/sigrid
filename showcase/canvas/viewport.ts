// The size of a preview's own window, which is the size of its Canvas frame.
import * as React from 'react'

export function useViewport() {
  const read = () => ({ width: window.innerWidth, height: window.innerHeight })
  const [size, setSize] = React.useState(read)
  React.useEffect(() => {
    const resize = () => setSize(read)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  return size
}
