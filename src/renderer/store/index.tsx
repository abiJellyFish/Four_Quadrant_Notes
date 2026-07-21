import { type ReactNode } from 'react';
import { UIProvider } from './UIStore';
import { TaskProvider } from './TaskContext';

export function AppProviders({ children }: { children: ReactNode }): JSX.Element {
  return (
    <UIProvider>
      <TaskProvider>
        {children}
      </TaskProvider>
    </UIProvider>
  );
}
