import React from 'react';
import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { StatusType } from '../../types';

export interface ToastMessage {
  id: string;
  type: StatusType;
  message: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const icons = {
          success: <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600" strokeWidth={1.75} />,
          error: <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.75} />,
          warning: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" strokeWidth={1.75} />,
          info: <Info className="h-4 w-4 shrink-0 text-[#006666]" strokeWidth={1.75} />,
        };

        const bgStyles = {
          success: 'bg-white border-slate-200 text-slate-900',
          error: 'bg-white border-rose-200 text-slate-900',
          warning: 'bg-white border-amber-200 text-slate-900',
          info: 'bg-[#004848]/10 border-[#004848]/20 text-[#004848]',
        };

        return (
          <div
            key={toast.id}
            className={`animate-scale-in flex items-center justify-between rounded-xl border px-4 py-3 shadow-lg pointer-events-auto ${bgStyles[toast.type]}`}
          >
            <div className="flex items-center gap-3 pr-2">
              {icons[toast.type]}
              <p className="text-[13px]">{toast.message}</p>
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              className="p-1 rounded-md hover:bg-black/5 text-slate-500 hover:text-slate-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default ToastContainer;
