import MainLayout from './components/layout/MainLayout';
import QuadrantGrid from './components/quadrant/QuadrantGrid';
import { AppProviders } from './store';
import { useTasks } from './store/TaskContext';
// useUI will be used in Phase 6 for ToastContainer

function AppContent(): JSX.Element {
  const { selectedTaskId } = useTasks();

  return (
    <>
      <MainLayout rightPanelContent={selectedTaskId
        ? <div className="text-gray-500 text-sm text-center">详情编辑将在后续任务实现</div>
        : undefined
      }>
        <QuadrantGrid />
      </MainLayout>
      {/* ToastContainer will be added in Phase 6 */}
    </>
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
