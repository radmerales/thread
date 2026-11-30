import { useVault } from "../store/vault";

export function Toasts() {
  const toasts = useVault((s) => s.toasts);
  const dismiss = useVault((s) => s.dismiss);

  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <button
          type="button"
          key={toast.id}
          className={`toast toast--${toast.kind}`}
          onClick={() => dismiss(toast.id)}
        >
          {toast.message}
        </button>
      ))}
    </div>
  );
}
