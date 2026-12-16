import { useContext, useEffect, useState } from 'react';
import { AuthContext, DataContext, ToastContext } from './contexts';

export function useData() {
  return useContext(DataContext);
}

export function useAuth() {
  return useContext(AuthContext);
}

export function useToast() {
  return useContext(ToastContext);
}

// Simulates network latency so the loading state can be demonstrated even
// though the data is local mock data.
export function useSimulatedLoad(ms = 350) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return ready;
}
