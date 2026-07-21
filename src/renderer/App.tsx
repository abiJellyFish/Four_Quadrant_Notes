import MainLayout from './components/layout/MainLayout';
import QuadrantGrid from './components/quadrant/QuadrantGrid';
import TaskEditor from './components/task/TaskEditor';
import ToastContainer from './components/common/ToastContainer';
import { AppProviders } from './store';
import { useTasks } from './store/TaskContext';

function AppContent(): JSX.Element {
  const { selectedTaskId, setSelectedTaskId, loadTasks } = useTasks();

  const rightPanelContent = selectedTaskId ? (
    <TaskEditor
      key={selectedTaskId}
      taskId={selectedTaskId}
      onClose={() => { setSelectedTaskId(null); loadTasks(); }}
    />
  ) : undefined;

  return (
    <MainLayout rightPanelContent={rightPanelContent}>
      <QuadrantGrid />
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
