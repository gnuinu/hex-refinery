import { useCallback, useState } from 'react';
import { useI18n } from '../state/i18n';

/**
 * 공유. 휴대폰은 시스템 공유 시트를 쓰고, 없으면 글과 주소를 복사한다.
 * 둘 다 네트워크를 쓰지 않으므로 오프라인 원칙과 CSP에 걸리지 않는다.
 */
export function useShare() {
  const { t } = useI18n();
  const [toast, setToast] = useState<string | null>(null);

  const share = useCallback(
    async (text: string, withText = false) => {
      const url = window.location.href;
      if (navigator.share) {
        try {
          await navigator.share({ title: t('app.title'), text, url });
        } catch {
          /* 공유를 취소한 경우도 여기로 온다. 복사로 넘어가지 않고 끝낸다. */
        }
        return;
      }
      try {
        await navigator.clipboard.writeText(withText ? `${text}\n${url}` : url);
        setToast(t(withText ? 'over.copied' : 'title.copied'));
      } catch {
        setToast(t('title.copyFailed'));
      }
      window.setTimeout(() => setToast(null), 1800);
    },
    [t],
  );

  return { share, toast };
}
