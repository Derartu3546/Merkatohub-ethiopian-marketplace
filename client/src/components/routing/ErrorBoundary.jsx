import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Page crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto max-w-xl space-y-3 px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Something broke on this page</h1>
        <p className="rounded-xl bg-rose-50 p-3 text-sm font-mono text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
          {String(this.state.error?.message ?? this.state.error)}
        </p>
        <button onClick={() => window.location.reload()} className="rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500">
          Reload
        </button>
      </div>
    );
  }
}