import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected interface error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-surface px-4">
          <div className="hud-panel-amber max-w-md p-8 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-accent" />
            <h1 className="mt-4 font-display text-xl font-bold text-white">
              SYSTEM DIAGNOSTIC FAULT
            </h1>
            <p className="mt-2 text-sm text-ink-muted">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="btn-primary mt-6"
            >
              <RotateCcw className="h-4 w-4" /> Reboot Interface
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
