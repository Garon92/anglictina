import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Problem } from './Problem';

/** Last resort for errors outside the router. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Problem title="Něco se pokazilo" detail={this.state.error.message}>
        Tvůj pokrok je v pořádku. Zkus stránku načíst znovu.
      </Problem>
    );
  }
}
