import { Component } from "react";

export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("UI crashed:", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-ink-950 px-6 text-center">
        <div className="max-w-md">
          <div className="label mb-3">Something broke</div>
          <h1 className="text-2xl font-semibold text-fog">This screen hit an unexpected error.</h1>
          <p className="mt-3 text-sm leading-6 text-fog-3">Your data is safe on the server. Reload to continue.</p>
          <button className="btn-primary mt-6" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      </div>
    );
  }
}
