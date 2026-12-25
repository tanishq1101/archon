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
    if (this.props.fallback) return this.props.fallback;
    return (
      <div className="grid min-h-screen place-items-center bg-paper px-6">
        <div className="max-w-md">
          <h1 className="title text-3xl text-ink">This page stopped working.</h1>
          <p className="mt-3 text-[15px] leading-7 text-ink-2">Anything you saved is safe. Reload the page to carry on.</p>
          <button type="button" className="btn-primary mt-6" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
