import React from 'react';
import { SettingsDrawer } from '@/Components/UI/SettingsDrawer';
import { MazeGeneratorDialog } from '@/Components/UI/MazeGeneratorDialog';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <div className="mazelab-bg relative h-screen w-screen overflow-hidden text-slate-100 select-none">
      {children}
      <SettingsDrawer />
      <MazeGeneratorDialog />
    </div>
  );
};
