import { createContext } from 'react';

// Context objects live in their own file so the Provider files export
// components only (keeps Vite Fast Refresh and ESLint happy).
export const DataContext = createContext(null);
export const AuthContext = createContext(null);
export const ToastContext = createContext(null);
