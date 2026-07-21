import MainLayout from './components/layout/MainLayout';
import QuadrantGrid from './components/quadrant/QuadrantGrid';
import TaskEditor from './components/task/TaskEditor';
import ToastContainer from './components/common/ToastContainer';
import FavoriteList from './components/favorites/FavoriteList';
import CalendarView from './components/history/CalendarView';
import ArchiveList from './components/archive/ArchiveList';
import { AppProviders } from './store';
import { useTasks } from './store/TaskContext';
import { useUI } from './store/UIStore';

function AppContent(): JSX.Element {
  const { selectedTaskId, setSelectedTaskId, loadTasks } = useTasks();
  const { activeView, setActiveView } = useUI();

  const rightPanelContent = selectedTaskId ? (
    <TaskEditor
      key={selectedTaskId}
      taskId={selectedTaskId}
      onClose={() => { setSelectedTaskId(null); loadTasks(); }}
    />
  ) : undefined;

  const renderMainContent = (): JSX.Element => {
    switch (activeView) {
      case 'quadrant':
        return <QuadrantGrid />;
      case 'favorites':
        return (
          <FavoriteList
            onSelectTask={setSelectedTaskId}
            onViewChange={setActiveView}
          />
        );
      case 'history':
        return <CalendarView />;
      case 'archives':
        return <ArchiveList />;
      default:
        return <QuadrantGrid />;
    }
  };

  return (
    <MainLayout rightPanelContent={rightPanelContent}>
      {renderMainContent()}
      <ToastContainer />
    </MainLayout>
  );
}

function App(): JSX.Element {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}

export default App;
