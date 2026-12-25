import React from 'react';

interface Props {
  /** Changing this (e.g. the route path) clears a caught error. */
  resetKey?: string;
  children: React.ReactNode;
}

interface State {
  error: Error | null;
}

/** Keeps one broken page from blanking the whole app; shows the error and a way out. */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Page crashed', error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 max-w-xl">
        <h2 className="text-base font-medium text-slate-900 m-0">This page could not be displayed</h2>
        <p className="text-sm text-slate-600 m-0">{this.state.error.message || 'An unexpected error occurred.'}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-4 h-9 bg-[#004848] hover:bg-[#006666] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
        >
          Reload page
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
