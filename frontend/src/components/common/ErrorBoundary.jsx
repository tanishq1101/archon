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
      <div className="grid-paper grid min-h-screen place-items-center bg-paper px-6">
        <div className="sheet max-w-md p-6">
          <div className="label mb-3 text-stop">Fault · UI</div>
          <h1 className="title text-3xl text-ink">This screen hit an unexpected error.</h1>
          <p className="mt-3 text-sm leading-6 text-ink-2">Your data is safe on the server. Reload to continue.</p>
          <button className="btn-primary mt-6" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      </div>
    );
  }
}
