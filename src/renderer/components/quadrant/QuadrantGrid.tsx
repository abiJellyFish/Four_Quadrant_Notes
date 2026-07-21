import QuadrantColumn from './QuadrantColumn';
import { QUADRANTS, QUADRANT_LABELS, QUADRANT_COLORS, type Quadrant } from '@shared/types';
import { useTasks } from '../../store/TaskContext';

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
