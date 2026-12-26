import React from 'react';
import { FolderOpen } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No records found',
  description = 'There are no items to display at this time.',
  action,
  icon = <FolderOpen className="h-6 w-6 text-slate-400" strokeWidth={1.5} />,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-white rounded-xl border border-slate-200 my-4">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100">{icon}</div>
      <h4 className="text-sm font-medium text-slate-800">{title}</h4>
      <p className="mt-1 mb-4 max-w-sm text-[13px] text-slate-500">{description}</p>
      {action && <div>{action}</div>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="h-9 rounded-lg bg-[var(--primary-color)] px-4 text-sm font-medium text-white transition-colors hover:bg-[var(--primary-hover)]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
