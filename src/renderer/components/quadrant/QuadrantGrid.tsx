import QuadrantColumn from './QuadrantColumn';
import { QUADRANTS, QUADRANT_LABELS, QUADRANT_COLORS, type Quadrant } from '@shared/types';
import { useTasks } from '../../store/TaskContext';
import { useUI } from '../../store/UIStore';

function QuadrantGrid(): JSX.Element {
  const { tasks, selectedTaskId, setSelectedTaskId, createTask } = useTasks();
  const { expandRightPanel } = useUI();

  const handleSelectTask = (id: string): void => {
    setSelectedTaskId(id);
    expandRightPanel();
  };

  return (
    <div className="flex-1 grid grid-cols-2 grid-rows-2 gap-1 bg-white overflow-hidden">
      {QUADRANTS.map(q => (
        <QuadrantColumn
          key={q}
          quadrant={q}
          label={QUADRANT_LABELS[q]}
          color={QUADRANT_COLORS[q]}
          tasks={tasks[q] || []}
          selectedTaskId={selectedTaskId}
          onSelectTask={handleSelectTask}
          onCreateTask={() => createTask(q)}
        />
      ))}
    </div>
  );
}

export default QuadrantGrid;
