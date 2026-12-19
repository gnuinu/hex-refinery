import { Component, type ErrorInfo, type ReactNode } from 'react';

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
        <p style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>일시적인 오류가 발생했어요</p>
        <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--dim)', lineHeight: 1.5 }}>
          페이지를 새로고침해 주세요. 문제가 계속되면 저장된 진행을 초기화할 수 있습니다.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button type="button" className="btn btn-main" onClick={this.handleReload}>
            새로고침
          </button>
          <button type="button" className="btn" onClick={this.handleResetAndReload}>
            저장된 진행 초기화 후 새로고침
          </button>
        </div>
      </main>
    );
  }
}
