// Seam for Antidraw's workspace store: here a workspace is the source open on the board (`tasks`, `app:specimen`). The
// board sets it, and the copied stores drop what they hold about the old source's frames, whose ids repeat in every
// source. Sigrid Canvas has no dashboard and no published site, so those stay as they are.
import { create } from 'zustand'

type WorkspaceStore = {
  activeWorkspaceId: string | null
  setActiveWorkspaceId: (id: string | null) => void
  dashboardShown: boolean
  publishedSite: unknown
}

export const useWorkspaceStore = create<WorkspaceStore>(set => ({
  activeWorkspaceId: null,
  setActiveWorkspaceId: activeWorkspaceId => set({ activeWorkspaceId }),
  dashboardShown: false,
  publishedSite: null,
}))
