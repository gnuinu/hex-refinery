import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getLocale, translate } from '../state/i18n';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled render error:', error, info);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleResetAndReload = (): void => {
    try {
      localStorage.removeItem('refinery.session.v3');
    } catch {
      /* 저장소 접근 실패 시에도 새로고침은 진행한다 */
    }
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    const locale = getLocale();

    return (
      <main
        className="app"
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          gap: 12,
        }}
      >
        <p style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
          {translate(locale, 'error.title')}
        </p>
        <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--dim)', lineHeight: 1.5 }}>
          {translate(locale, 'error.body')}
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button type="button" className="btn btn-main" onClick={this.handleReload}>
            {translate(locale, 'error.reload')}
          </button>
          <button type="button" className="btn" onClick={this.handleResetAndReload}>
            {translate(locale, 'error.resetReload')}
          </button>
        </div>
      </main>
    );
  }
}
