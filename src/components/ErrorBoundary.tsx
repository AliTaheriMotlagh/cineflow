import { Component, type ReactNode } from 'react';
import { translate } from '@/i18n';
import { useSettings } from '@/store/settings';

/** Keeps one broken page from taking down the whole studio. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (!this.state.error) return this.props.children;
    const lang = useSettings.getState().lang;
    return (
      <div role="alert" className="glass rounded-2xl p-8 text-center max-w-lg mx-auto mt-10">
        <p className="font-semibold">{translate(lang, 'common.error')}</p>
        <p className="text-xs text-muted mt-2 font-mono" dir="ltr">{this.state.error.message}</p>
        <button className="mt-4 rounded-xl bg-gold text-ink px-4 py-2 text-sm font-semibold" onClick={() => this.setState({ error: null })}>{translate(lang, 'common.retry')}</button>
      </div>
    );
  }
}
