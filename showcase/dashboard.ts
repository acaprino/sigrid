// Shared chart measurements for full-window dashboards and embedded theme examples.
import * as React from 'react'

// Use the panel's own width, including inside the comparison page. A short, wide window still needs both rows.
export function useDashboardChartHeight(desktop: boolean, phoneHeight: number) {
  const [dashboard, setDashboard] = React.useState<HTMLDivElement | null>(null)
  const [height, setHeight] = React.useState(phoneHeight)
  React.useLayoutEffect(() => {
    if (!dashboard || !desktop) return
    const resize = () => {
      const room = Math.min(dashboard.clientWidth * 0.145, window.innerHeight * 0.28)
      setHeight(Math.max(190, Math.min(600, Math.round(room))))
    }
    const observer = new ResizeObserver(resize)
    observer.observe(dashboard)
    window.addEventListener('resize', resize)
    resize()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [dashboard, desktop])
  return [setDashboard, desktop ? height : phoneHeight] as const
}
