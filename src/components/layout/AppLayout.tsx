import React from 'react';
import styled from 'styled-components';
import { useUIStore } from '@/stores/uiStore';
import { TitleBar } from './TitleBar';

interface AppLayoutProps {
  children: React.ReactNode;
  onAbout?: () => void;
  onMedia?: () => void;
}

const Root = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  overflow: hidden;
`;

const LayoutContainer = styled.div`
  display: flex;
  flex: 1;
  overflow: hidden;
`;

const Overlay = styled.div<{ $visible: boolean }>`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: ${({ $visible }) => ($visible ? 'block' : 'none')};
    position: fixed;
    inset: 0;
    z-index: ${({ theme }) => theme.zIndex.sidebar - 1};
    background: rgba(0, 0, 0, 0.4);
  }
`;

const SidebarArea = styled.aside<{ $open: boolean }>`
  flex-shrink: 0;
  width: ${({ $open }) => ($open ? '280px' : '0')};
  overflow: hidden;
  transition: width ${({ theme }) => theme.transitions.normal};

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    position: fixed;
    top: 0;
    left: 0;
    height: 100%;
    z-index: ${({ theme }) => theme.zIndex.sidebar};
    width: ${({ $open }) => ($open ? '280px' : '0')};
  }
`;

const MainContent = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
`;

export const AppLayout: React.FC<AppLayoutProps> = ({ children, onAbout, onMedia }) => {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);

  // Children should be [Sidebar, MainContent]
  const childArray = React.Children.toArray(children);
  const sidebar = childArray[0];
  const main = childArray[1];

  return (
    <Root>
      <TitleBar onAbout={onAbout} onMedia={onMedia} />
      <LayoutContainer>
        <Overlay $visible={sidebarOpen} onClick={toggleSidebar} aria-hidden="true" />
        <SidebarArea $open={sidebarOpen} role="navigation">
          {sidebar}
        </SidebarArea>
        <MainContent role="main">
          {main}
        </MainContent>
      </LayoutContainer>
    </Root>
  );
};
