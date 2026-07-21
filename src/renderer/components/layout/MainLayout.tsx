import { useState, type ReactNode } from 'react';
import LeftSidebar from './LeftSidebar';
import RightPanel from './RightPanel';

interface MainLayoutProps {
  children: ReactNode;
  rightPanelContent?: ReactNode;
}

function MainLayout({ children, rightPanelContent }: MainLayoutProps): JSX.Element {
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);

  return (
    <div className="flex w-screen h-screen bg-gray-900">
      <LeftSidebar collapsed={leftCollapsed} onToggle={() => setLeftCollapsed(!leftCollapsed)} />
      <main className="flex-1 flex flex-col overflow-hidden">
        {children}
      </main>
      <RightPanel collapsed={rightCollapsed} onToggle={() => setRightCollapsed(!rightCollapsed)}>
        {rightPanelContent}
      </RightPanel>
    </div>
  );
}

export default MainLayout;
