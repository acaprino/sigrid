// The `./virtual` entry renders only visible list or conversation rows. Its separate entry keeps
// TanStack Virtual out of apps that only use short lists.
export { VirtualList, type VirtualListProps } from './components/virtual-list'
export { VirtualConversation, type VirtualConversationHandle, type VirtualConversationProps } from './components/virtual-conversation'
