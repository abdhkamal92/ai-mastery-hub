import { Component, type ReactNode } from 'react';

/** Keeps the app shell (and its navigation) alive when one page throws. */
export default class ErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="card mx-auto max-w-xl space-y-3 p-6">
        <h1 className="text-lg font-bold">This page hit an error</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">The rest of the app still works. Pick another tab, or reload this page.</p>
        <pre className="overflow-auto rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-800">{this.state.error.message}</pre>
        <button className="btn-primary" onClick={() => location.reload()}>Reload</button>
      </div>
    );
  }
}
