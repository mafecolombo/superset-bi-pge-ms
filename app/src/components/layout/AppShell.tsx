import { createContext, useContext, useState } from 'react'
import Sidebar from './Sidebar'
import TopBar from './TopBar'

interface SidebarCtx {
  isOpen: boolean
  toggle: () => void
  close: () => void
}

const SidebarContext = createContext<SidebarCtx>({
  isOpen: false,
  toggle: () => {},
  close: () => {},
})

export const useSidebar = () => useContext(SidebarContext)

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <SidebarContext.Provider
      value={{
        isOpen,
        toggle: () => setIsOpen((v) => !v),
        close: () => setIsOpen(false),
      }}
    >
      <div className="flex h-screen overflow-hidden bg-background">
        {/* Mobile backdrop */}
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-20 md:hidden"
            onClick={() => setIsOpen(false)}
          />
        )}

        <Sidebar />

        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <TopBar />
          {/* overflow-hidden + flex-col lets children fill remaining height */}
          <main className="flex-1 overflow-hidden flex flex-col min-h-0">{children}</main>
        </div>
      </div>
    </SidebarContext.Provider>
  )
}
