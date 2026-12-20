import { describe, expect, it } from 'vitest';
import {
  detectLocale,
  formatMessage,
  LOCALES,
  MESSAGES,
  translate,
} from './i18n';

describe('i18n detectLocale', () => {
  it('지원하는 언어 태그를 올바르게 감지한다', () => {
    expect(detectLocale(['ko-KR', 'en-US'])).toBe('ko');
    expect(detectLocale(['en-US'])).toBe('en');
    expect(detectLocale(['ja-JP'])).toBe('ja');
    expect(detectLocale(['zh-CN'])).toBe('zh');
    expect(detectLocale(['zh-Hans-SG'])).toBe('zh');
    expect(detectLocale(['fr-FR', 'ko'])).toBe('ko');
  });

  it('알 수 없는 언어 또는 빈 목록이면 en으로 fallback한다', () => {
    expect(detectLocale(['fr-FR', 'de-DE'])).toBe('en');
    expect(detectLocale([''])).toBe('en');
    expect(detectLocale([])).toBe('en');
  });
});

describe('i18n messages parity', () => {
  it('4개 언어(ko, en, ja, zh)의 번역 키 집합이 완전히 동일하다', () => {
    const baseKeys = Object.keys(MESSAGES.ko).sort();
    for (const locale of LOCALES) {
      const keys = Object.keys(MESSAGES[locale]).sort();
      expect(keys).toEqual(baseKeys);
      for (const k of keys) {
        expect(MESSAGES[locale][k as keyof typeof MESSAGES.ko].length).toBeGreaterThan(0);
      }
    }
  });
});

describe('i18n formatMessage & translate', () => {
  it('파라미터를 치환하고 누락된 키는 그대로 둔다', () => {
    expect(formatMessage('{count}연결 +{gained}', { count: 4, gained: 120 })).toBe('4연결 +120');
    expect(formatMessage('Best {score} {unknown}', { score: 900 })).toBe('Best 900 {unknown}');
    expect(translate('en', 'banner.drop', { count: 5, gained: 300 })).toBe('Drop 5 +300');
    expect(translate('ja', 'title.best', { score: '1,200' })).toBe('ベスト 1,200');
    expect(translate('zh', 'hud.shots', { count: 2 })).toBe('2发');
  });
});
