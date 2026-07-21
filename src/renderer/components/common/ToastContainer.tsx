import { useUI } from '../../store/UIStore';

function ToastContainer(): JSX.Element | null {
  const { toasts, dismissToast } = useUI();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map(toast => (
        <div
          key={toast.id}
          onClick={() => dismissToast(toast.id)}
          className={`px-4 py-2 rounded shadow-lg text-sm cursor-pointer transition-opacity max-w-xs
            ${toast.type === 'error'
              ? 'bg-red-900 text-red-200 border border-red-700'
              : 'bg-green-900 text-green-200 border border-green-700'
            }`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}

export default ToastContainer;
