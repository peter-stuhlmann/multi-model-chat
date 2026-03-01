import React from 'react';
import styled from 'styled-components';
import { useUIStore } from '@/stores/uiStore';

interface AppLayoutProps {
  children: React.ReactNode;
}

const LayoutContainer = styled.div`
  display: flex;
  width: 100%;
  height: 100vh;
  overflow: hidden;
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

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);

  // Children should be [Sidebar, MainContent]
  const childArray = React.Children.toArray(children);
  const sidebar = childArray[0];
  const main = childArray[1];

  return (
    <LayoutContainer>
      <SidebarArea $open={sidebarOpen}>
        {sidebar}
      </SidebarArea>
      <MainContent>
        {main}
      </MainContent>
    </LayoutContainer>
  );
};
