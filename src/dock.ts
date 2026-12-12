// The `./dock` entry of the package: a dock of panels (Dockview, in the toolkit's look and words). It is apart from the
// entry of the assemblies because it brings Dockview with it: an app without a dock does not load it. Dockview's
// stylesheet and the toolkit's look of it are put in the page by the part; the app imports no CSS. The types of Dockview
// an app writes its panels and its layout with are here too, so the app does not depend on `dockview-react` itself.
export {
  DOCK_GROUP_ACTIONS,
  DOCK_LAYOUT_DELAY_MS,
  DOCK_TABS_BELOW,
  Dock,
  DockGroupActions,
  DockTab,
  dockTabMenu,
  isDockLayout,
  restoreDockLayout,
  type DockLayoutOptions,
  useDockPanelVisible,
  useDockTitle,
  type DockGroupAction,
  type DockProps,
  type DockTabParams,
  type DockTabProps,
} from './assemblies/Dock'
export type {
  AddPanelOptions,
  DockviewApi,
  DockviewGroupPanel,
  DockviewGroupPanelApi,
  DockviewPanelApi,
  GetTabContextMenuItemsParams,
  IDockviewHeaderActionsProps,
  IDockviewPanel,
  IDockviewPanelHeaderProps,
  IDockviewPanelProps,
  IWatermarkPanelProps,
  ReactContextMenuItemConfig,
  SerializedDockview,
} from 'dockview-react'
