// @acaprino/sigrid/layout, the frame of an app and its regions: `AppShell` with its two forms, the title bar, the
// toolbar, the sidebar and its rows, the inspector, a panel, the split of a list and its detail. It stands on the
// primitives and the components; the parts a region is laid out with inside (`Column`, `Cluster`, `Text`…) are
// primitives.
export { APP_SHELL_STEPS, AppShell, AppShellContext, Inspector, appShellLayout, useAppShell, type AppShellLayout, type AppShellProps, type AppShellSteps, type InspectorProps } from './layout/app-shell'
export { BottomTab, BottomTabs, type BottomTabProps, type BottomTabsProps } from './layout/bottom-tabs'
export { ContentSplit, type ContentSplitProps } from './layout/content-split'
export { DocumentTab, DocumentTabs, type DocumentTabProps, type DocumentTabsProps } from './layout/document-tabs'
export { Drawer, type DrawerProps } from './layout/drawer'
export { DrawerButton, type DrawerButtonProps } from './layout/drawer-button'
export { Menubar, type MenubarMenu, type MenubarProps } from './layout/menubar'
export { NAV_PAGES_SWIPE, NavPages, type NavPage, type NavPagesProps } from './layout/nav-pages'
export { Panel, type PanelProps } from './layout/panel'
export { ReadingLayout, type ReadingLayoutProps } from './layout/reading-layout'
export { PillBar, type PillBarAction, type PillBarItem, type PillBarProps } from './layout/pill-bar'
export { Rail, type RailProps } from './layout/rail'
export { SheetPile, type SheetPileItem, type SheetPileProps, type SheetPileTone } from './layout/sheet-pile'
export { NavItem, NavList, type NavItemProps, type NavListProps } from './layout/nav-list'
export { Sidebar, SidebarGroup, type SidebarGroupProps, type SidebarProps } from './layout/sidebar'
export { SidebarAccount, type SidebarAccountProps } from './layout/sidebar-account'
export { SidebarRow, type SidebarRowProps } from './layout/sidebar-row'
export { TitleBar, TitleBarDragContext, TitleBarSizeContext, WindowControls, type TitleBarDragProps, type TitleBarProps, type WindowControlsProps } from './layout/title-bar'
export { SplitPane, type SplitPaneProps } from './layout/split-pane'
export { Toolbar, ToolbarBrand, brandInitial, ToolbarButton, ToolbarGroup, ToolbarPager, ToolbarSearch, ToolbarSeparator, ToolbarSpacer, ToolbarTab, ToolbarTabs, ToolbarTitle, type ToolbarBrandProps, type ToolbarButtonProps, type ToolbarGroupProps, type ToolbarPagerProps, type ToolbarProps, type ToolbarSearchProps, type ToolbarTabProps, type ToolbarTabsProps } from './layout/toolbar'
