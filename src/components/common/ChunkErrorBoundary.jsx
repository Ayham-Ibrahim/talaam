import { Component } from "react";

/**
 * Last-resort fallback for lazy route chunks: lazyWithRetry already handles
 * the common case (stale deploy) with a single silent reload, so reaching
 * this boundary means a second/real failure — show a manual recovery
 * action instead of a blank white screen.
 */
export class ChunkErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-canvas px-6 text-center font-cairo">
          <p className="text-base text-ink">
            حدث خطأ أثناء تحميل الصفحة. يرجى تحديث الصفحة والمحاولة مرة أخرى.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-btn bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-soft"
          >
            تحديث الصفحة
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
