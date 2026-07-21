import QuadrantColumn from './QuadrantColumn';
import { QUADRANTS, QUADRANT_LABELS, type Quadrant } from '@shared/types';
import { useTasks } from '../../store/TaskContext';

const QUADRANT_COLORS: Record<Quadrant, string> = {
  'urgent-important': '#EF4444',
  'not-urgent-important': '#3B82F6',
  'urgent-not-important': '#F97316',
  'not-urgent-not-important': '#6B7280',
};

function QuadrantGrid(): JSX.Element {
  const { tasks, selectedTaskId, setSelectedTaskId, createTask } = useTasks();

  return (
    <div className="flex-1 grid grid-cols-2 grid-rows-2 gap-0.5 bg-gray-700">
      {QUADRANTS.map(q => (
        <QuadrantColumn
          key={q}
          quadrant={q}
          label={QUADRANT_LABELS[q]}
          color={QUADRANT_COLORS[q]}
          tasks={tasks[q] || []}
          selectedTaskId={selectedTaskId}
          onSelectTask={setSelectedTaskId}
          onCreateTask={() => createTask(q)}
        />
      ))}
    </div>
  );
}

export default QuadrantGrid;
