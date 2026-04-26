import { createContext, useCallback, useContext, useMemo, useState } from 'react';

type ToastItem = { id: string; type: 'success' | 'error'; message: string; title?: string };

const ToastContext = createContext<{
  push: (type: ToastItem['type'], message: string, title?: string) => void;
}>({
  push: () => undefined,
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((type: ToastItem['type'], message: string, title?: string) => {
    const item = { id: crypto.randomUUID(), type, message, title };
    setItems((current) => [...current, item]);
    window.setTimeout(() => {
      setItems((current) => current.filter((entry) => entry.id !== item.id));
    }, 3600);
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack">
        {items.map((item) => (
          <div key={item.id} className={`alert toast-card ${item.type === 'success' ? 'success' : 'error'}`}>
            {item.title ? <div style={{ fontWeight: 700, marginBottom: 4 }}>{item.title}</div> : null}
            <div>{item.message}</div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
