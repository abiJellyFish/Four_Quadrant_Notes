import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

export interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
  createdAt: number;
}

type EditorMode = 'view' | 'edit';

interface UIState {
  activeView: 'quadrant' | 'history' | 'favorites' | 'archives' | 'completed';
  setActiveView: (view: 'quadrant' | 'history' | 'favorites' | 'archives' | 'completed') => void;
  rightCollapsed: boolean;
  setRightCollapsed: (collapsed: boolean) => void;
  expandRightPanel: () => void;
  editorMode: EditorMode;
  setEditorMode: (mode: EditorMode) => void;
  toasts: Toast[];
  showToast: (type: Toast['type'], message: string) => void;
  dismissToast: (id: number) => void;
}

const UIContext = createContext<UIState | null>(null);
let toastIdCounter = 0;

export function UIProvider({ children }: { children: ReactNode }): JSX.Element {
  const [activeView, setActiveView] = useState<UIState['activeView']>('quadrant');
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [editorMode, setEditorMode] = useState<EditorMode>('view');
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((type: Toast['type'], message: string) => {
    const id = ++toastIdCounter;
    const toast: Toast = { id, type, message, createdAt: Date.now() };
    setToasts(prev => [...prev, toast]);
    // 3 秒后自动消失
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  const expandRightPanel = useCallback(() => {
    setRightCollapsed(false);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <UIContext.Provider value={{ activeView, setActiveView, rightCollapsed, setRightCollapsed, expandRightPanel, editorMode, setEditorMode, toasts, showToast, dismissToast }}>
      {children}
    </UIContext.Provider>
  );
}

export function useUI(): UIState {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used within UIProvider');
  return ctx;
}
