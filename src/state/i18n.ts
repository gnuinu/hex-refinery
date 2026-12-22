import { useCallback, useSyncExternalStore } from 'react';

export const LOCALES = ['ko', 'en', 'ja', 'zh'] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_KEY = 'refinery.lang.v1';

export const LOCALE_LABEL: Record<Locale, string> = {
  ko: 'KO',
  en: 'EN',
  ja: 'JA',
  zh: 'ZH',
};

const ko = {
  'app.title': 'Hex Refinery',
  'app.tagline': '같은 색 둘만 붙어도 터지는 육각 버블 슈터',
  'app.installHint': '설치하면 인터넷 없이도 즐길 수 있습니다',
  'lang.ariaLabel': '언어 선택',

  'title.best': '최고 {score}',
  'title.continue': '이어하기',
  'title.newGame': '새 게임',
  'title.start': '게임 시작',
  'title.help': '게임 방법',
  'title.share': '공유하기',
  'title.copied': '주소를 복사했습니다',
  'title.copyFailed': '주소를 복사하지 못했습니다',

  'hud.score': '점수',
  'hud.combo': '콤보',
  'hud.best': '최고',
  'hud.descent': '하강까지',
  'hud.shots': '{count}발',
  'hud.unmute': '소리 켜기',
  'hud.mute': '음소거',
  'hud.openMenu': '메뉴 열기',
  'hud.menu': '메뉴',

  'board.ariaLabel': '게임 보드',
  'board.swapNext': '다음 탄과 교체',
  'board.hint': '마우스로 조준하고 클릭해 발사 · NEXT나 S로 구슬 교체',
  'board.hintTouch': '누른 채 조준하고 떼면 발사 · NEXT를 눌러 구슬 교체',
  'board.cancel': '떼면 발사하지 않습니다',
  'deck.combo': '콤보 배율',

  'menu.dialogLabel': '일시정지 메뉴',
  'menu.paused': '일시정지',
  'menu.best': '최고 {score}',
  'menu.resume': '계속하기',
  'menu.restart': '다시 시작',
  'menu.title': '처음 화면',

  'over.label': '게임 종료',
  'over.best': '최고 {score}',
  'over.restart': '다시 시작',
  'over.title': '처음 화면',
  'over.record': '새 최고 기록',
  'over.popped': '터뜨린 구슬',
  'over.maxCombo': '최대 콤보',
  'over.maxDrop': '한 번에 떨어뜨린 구슬',
  'over.share': '점수 공유',
  'over.copied': '점수와 주소를 복사했습니다',
  'over.shareText': 'Hex Refinery에서 {score}점을 냈습니다',

  'banner.item': '{item} +{gained}',
  'banner.drop': '{count}개 낙하 +{gained}',
  'banner.allClear': '올클리어!',

  'item.bomb': '폭탄',
  'item.line': '번개',
  'item.color': '별',

  'help.title': '게임 방법',
  'help.close': '닫기',
  'help.basic.heading': '기본',
  'help.basic.p1a': '아래 발사구에서 구슬을 쏘아 천장에 매달린 덩어리에 붙입니다. 같은 색이 ',
  'help.basic.p1b': '{min}개 이상',
  'help.basic.p1c': ' 이어지면 전부 터집니다.',
  'help.basic.p2a': '천장과의 연결이 끊긴 덩어리는 통째로 떨어지고, ',
  'help.basic.p2b': '떨어뜨린 덩어리가 클수록',
  'help.basic.p2c': ' 점수가 크게 오릅니다. 색을 맞추는 것보다 밑동을 끊는 쪽이 훨씬 많이 남습니다.',
  'help.basic.p3': '{descent}발마다 천장이 한 줄 내려옵니다. 붉은 선까지 닿으면 끝입니다.',
  'help.items.heading': '아이템',
  'help.items.lead': '문양이 있는 구슬은 사라질 때 효과가 터지고, 그 효과가 또 다른 아이템을 건드리면 연쇄됩니다.',
  'help.items.bomb': '맞닿은 6칸을 함께 없앱니다',
  'help.items.line': '그 구슬이 있는 가로줄을 통째로 없앱니다',
  'help.items.color': '보드에 남은 같은 색을 전부 없앱니다',
  'help.combo.heading': '콤보',
  'help.combo.body':
    '연속으로 터뜨릴수록 그 발의 점수 전체에 배율이 붙습니다. 최대 ×{mult}까지 오르고, 한 발이라도 헛치면 처음으로 돌아갑니다.',
  'help.controls.heading': '조작',
  'help.controls.p1': '화면을 눌러 조준하고 떼면 발사됩니다. 조준 중 같은 색 2개 이상이 이어지면 터질 구슬이 미리 표시됩니다.',
  'help.controls.p2': '키보드는 ← → 로 조준, 스페이스 또는 엔터로 발사, S/↑/↓ 로 탄 교체, Esc 로 일시정지 메뉴를 엽니다.',
  'help.controls.p3': '발사구 옆 NEXT 슬롯을 누르거나 클릭해도 현재 탄과 교체됩니다.',
  'help.controls.p4': '조준을 물리려면 손가락을 발사구 아래로 내린 뒤 떼면 됩니다.',

  'error.title': '일시적인 오류가 발생했어요',
  'error.body': '페이지를 새로고침해 주세요. 문제가 계속되면 저장된 진행을 초기화할 수 있습니다.',
  'error.reload': '새로고침',
  'error.resetReload': '저장된 진행 초기화 후 새로고침',
} as const;

export type MessageKey = keyof typeof ko;

const en: Record<MessageKey, string> = {
  'app.title': 'Hex Refinery',
  'app.tagline': 'Pop hex bubbles, two at a time',
  'app.installHint': 'Install to play offline anytime',
  'lang.ariaLabel': 'Language',

  'title.best': 'Best {score}',
  'title.continue': 'Continue',
  'title.newGame': 'New Game',
  'title.start': 'Play',
  'title.help': 'How to Play',
  'title.share': 'Share',
  'title.copied': 'Link copied',
  'title.copyFailed': 'Failed to copy link',

  'hud.score': 'Score',
  'hud.combo': 'Combo',
  'hud.best': 'Best',
  'hud.descent': 'Drop in',
  'hud.shots': '{count}',
  'hud.unmute': 'Unmute',
  'hud.mute': 'Mute',
  'hud.openMenu': 'Open menu',
  'hud.menu': 'Menu',

  'board.ariaLabel': 'Game board',
  'board.swapNext': 'Swap with next orb',
  'board.hint': 'Move the mouse to aim, click to shoot · NEXT or S swaps orbs',
  'board.hintTouch': 'Hold to aim, let go to shoot · tap NEXT to swap',
  'board.cancel': 'Let go to cancel',
  'deck.combo': 'Combo multiplier',

  'menu.dialogLabel': 'Pause menu',
  'menu.paused': 'Paused',
  'menu.best': 'Best {score}',
  'menu.resume': 'Resume',
  'menu.restart': 'Restart',
  'menu.title': 'Title Screen',

  'over.label': 'Game Over',
  'over.best': 'Best {score}',
  'over.restart': 'Play Again',
  'over.title': 'Title Screen',
  'over.record': 'New best score',
  'over.popped': 'Orbs popped',
  'over.maxCombo': 'Longest combo',
  'over.maxDrop': 'Biggest drop',
  'over.share': 'Share score',
  'over.copied': 'Score and link copied',
  'over.shareText': 'I scored {score} in Hex Refinery',

  'banner.item': '{item} +{gained}',
  'banner.drop': 'Drop {count} +{gained}',
  'banner.allClear': 'All Clear!',

  'item.bomb': 'Bomb',
  'item.line': 'Line',
  'item.color': 'Star',

  'help.title': 'How to Play',
  'help.close': 'Close',
  'help.basic.heading': 'Basics',
  'help.basic.p1a': 'Shoot orbs from the launcher to attach them to the ceiling. Matching ',
  'help.basic.p1b': '{min} or more',
  'help.basic.p1c': ' of the same color pops them.',
  'help.basic.p2a': 'Clusters disconnected from the ceiling drop all at once, and ',
  'help.basic.p2b': 'bigger drops',
  'help.basic.p2c': ' score much higher. Cutting supports beats simple matching.',
  'help.basic.p3': 'A new row drops every {descent} shots. Reaching the red line ends the run.',
  'help.items.heading': 'Items',
  'help.items.lead': 'Marked orbs trigger effects when cleared and chain into other items they hit.',
  'help.items.bomb': 'Clears the 6 surrounding cells',
  'help.items.line': 'Clears the entire horizontal row',
  'help.items.color': 'Clears every orb of the same color on the board',
  'help.combo.heading': 'Combo',
  'help.combo.body':
    'Consecutive clears multiply the entire shot score up to ×{mult}. Missing a clear resets the combo.',
  'help.controls.heading': 'Controls',
  'help.controls.p1': 'Aim by dragging or moving the pointer and release to fire. Potential matches of 2+ are highlighted while aiming.',
  'help.controls.p2': 'Keyboard: ← → to aim, Space/Enter to fire, S/↑/↓ to swap orbs, Esc to toggle pause menu.',
  'help.controls.p3': 'Tap or click the NEXT slot beside the launcher to swap the current orb.',
  'help.controls.p4': 'To cancel a shot, slide below the launcher before letting go.',

  'error.title': 'Something went wrong',
  'error.body': 'Please reload the page. If the issue persists, you can clear saved progress.',
  'error.reload': 'Reload',
  'error.resetReload': 'Reset saved progress & reload',
};

const ja: Record<MessageKey, string> = {
  'app.title': 'Hex Refinery',
  'app.tagline': '同じ色が2つ並ぶだけで消える六角バブルシューター',
  'app.installHint': 'インストールするとオフラインでも遊べます',
  'lang.ariaLabel': '言語選択',

  'title.best': 'ベスト {score}',
  'title.continue': 'つづきから',
  'title.newGame': '新しいゲーム',
  'title.start': 'スタート',
  'title.help': '遊び方',
  'title.share': '共有',
  'title.copied': 'URLをコピーしました',
  'title.copyFailed': 'URLのコピーに失敗しました',

  'hud.score': 'スコア',
  'hud.combo': 'コンボ',
  'hud.best': 'ベスト',
  'hud.descent': '降下まで',
  'hud.shots': '{count}発',
  'hud.unmute': 'ミュート解除',
  'hud.mute': 'ミュート',
  'hud.openMenu': 'メニューを開く',
  'hud.menu': 'メニュー',

  'board.ariaLabel': 'ゲームボード',
  'board.swapNext': '次の弾と入れ替え',
  'board.hint': 'マウスで照準、クリックで発射 · NEXT か S で入れ替え',
  'board.hintTouch': '押して照準、離して発射 · NEXT をタップで入れ替え',
  'board.cancel': '離すと発射しません',
  'deck.combo': 'コンボ倍率',

  'menu.dialogLabel': '一時停止メニュー',
  'menu.paused': '一時停止',
  'menu.best': 'ベスト {score}',
  'menu.resume': '再開',
  'menu.restart': 'やり直す',
  'menu.title': 'タイトルへ',

  'over.label': 'ゲームオーバー',
  'over.best': 'ベスト {score}',
  'over.restart': 'もう一度',
  'over.title': 'タイトルへ',
  'over.record': 'ベスト更新',
  'over.popped': '消した玉',
  'over.maxCombo': '最大コンボ',
  'over.maxDrop': '一度に落とした玉',
  'over.share': 'スコアを共有',
  'over.copied': 'スコアとURLをコピーしました',
  'over.shareText': 'Hex Refinery で {score} 点を出しました',

  'banner.item': '{item} +{gained}',
  'banner.drop': '落下 {count}個 +{gained}',
  'banner.allClear': 'オールクリア！',

  'item.bomb': 'ボム',
  'item.line': 'ライン',
  'item.color': 'スター',

  'help.title': '遊び方',
  'help.close': '閉じる',
  'help.basic.heading': '基本',
  'help.basic.p1a': '下のランチャーから玉を撃ち、天井の塊にくっつけます。同じ色が',
  'help.basic.p1b': '{min}個以上',
  'help.basic.p1c': 'つながると消えます。',
  'help.basic.p2a': '天井と切り離された塊はまとめて落下し、',
  'help.basic.p2b': '大きい塊ほど',
  'help.basic.p2c': '高得点になります。色を揃えるより根元を切るのがコツです。',
  'help.basic.p3': '{descent}発ごとに天井が1行下がります。赤い線に触れると終了です。',
  'help.items.heading': 'アイテム',
  'help.items.lead': '模様付きの玉は消えると効果が発動し、巻き込んだ別のアイテムへ連鎖します。',
  'help.items.bomb': '周囲6マスをまとめて消します',
  'help.items.line': 'その横一列をすべて消します',
  'help.items.color': '盤面の同じ色をすべて消します',
  'help.combo.heading': 'コンボ',
  'help.combo.body':
    '連続で消すほどスコア全体に倍率がかかり、最大×{mult}まで上昇します。1発外すとリセットされます。',
  'help.controls.heading': '操作',
  'help.controls.p1': '押して照準、離して発射します。照準中に同じ色が2個以上つながる場合、消える玉をプレビュー表示します。',
  'help.controls.p2': 'キーボード: ← → で照準、Space/Enter で発射、S/↑/↓ で弾入替、Esc でメニュー。',
  'help.controls.p3': 'ランチャー横の NEXT スロットをタップ/クリックしても入れ替えできます。',
  'help.controls.p4': '発射をやめたいときは、指をランチャーの下まで下げて離します。',

  'error.title': '一時的なエラーが発生しました',
  'error.body': 'ページを再読み込みしてください。続く場合は保存データを初期化できます。',
  'error.reload': '再読み込み',
  'error.resetReload': '保存データを初期化して再読み込み',
};

const zh: Record<MessageKey, string> = {
  'app.title': 'Hex Refinery',
  'app.tagline': '同色两个相连即可消除的六角泡泡射击',
  'app.installHint': '安装后可离线畅玩',
  'lang.ariaLabel': '选择语言',

  'title.best': '最高 {score}',
  'title.continue': '继续游戏',
  'title.newGame': '新游戏',
  'title.start': '开始游戏',
  'title.help': '玩法说明',
  'title.share': '分享',
  'title.copied': '已复制链接',
  'title.copyFailed': '复制链接失败',

  'hud.score': '分数',
  'hud.combo': '连击',
  'hud.best': '最高',
  'hud.descent': '下降倒计',
  'hud.shots': '{count}发',
  'hud.unmute': '开启声音',
  'hud.mute': '静音',
  'hud.openMenu': '打开菜单',
  'hud.menu': '菜单',

  'board.ariaLabel': '游戏棋盘',
  'board.swapNext': '切换下一颗球',
  'board.hint': '移动鼠标瞄准，点击发射 · NEXT 或 S 切换',
  'board.hintTouch': '按住瞄准，松开发射 · 点 NEXT 切换',
  'board.cancel': '松开则不发射',
  'deck.combo': '连击倍率',

  'menu.dialogLabel': '暂停菜单',
  'menu.paused': '已暂停',
  'menu.best': '最高 {score}',
  'menu.resume': '继续',
  'menu.restart': '重新开始',
  'menu.title': '返回标题',

  'over.label': '游戏结束',
  'over.best': '最高 {score}',
  'over.restart': '再来一局',
  'over.title': '返回标题',
  'over.record': '新纪录',
  'over.popped': '消除球数',
  'over.maxCombo': '最长连击',
  'over.maxDrop': '单次最多掉落',
  'over.share': '分享分数',
  'over.copied': '已复制分数和链接',
  'over.shareText': '我在 Hex Refinery 得了 {score} 分',

  'banner.item': '{item} +{gained}',
  'banner.drop': '掉落 {count}个 +{gained}',
  'banner.allClear': '全清！',

  'item.bomb': '炸弹',
  'item.line': '闪电',
  'item.color': '星星',

  'help.title': '玩法说明',
  'help.close': '关闭',
  'help.basic.heading': '基本规则',
  'help.basic.p1a': '从下方发射器射出彩球贴到顶部。同色相连',
  'help.basic.p1b': '{min}个及以上',
  'help.basic.p1c': '即可消除。',
  'help.basic.p2a': '与顶部断开连接的球团会整块掉落，',
  'help.basic.p2b': '掉落数量越多',
  'help.basic.p2c': '得分越高。切断连接点比单纯消除更划算。',
  'help.basic.p3': '每发射 {descent} 发顶部下移一行，触碰红线即结束。',
  'help.items.heading': '道具',
  'help.items.lead': '带图标的球在消除时触发效果，波及到其他道具时会连锁引爆。',
  'help.items.bomb': '消除周围 6 个格子',
  'help.items.line': '消除所在整行',
  'help.items.color': '消除棋盘上所有同色球',
  'help.combo.heading': '连击',
  'help.combo.body': '连续消除会使本发总分获得倍率加成，最高 ×{mult}；空发则归零。',
  'help.controls.heading': '操作',
  'help.controls.p1': '按住拖动瞄准，松开发射。瞄准时若可消除 2 个及以上同色球会高亮预览。',
  'help.controls.p2': '键盘：← → 瞄准，空格/回车发射，S/↑/↓ 切换球，Esc 打开菜单。',
  'help.controls.p3': '点击发射器旁的 NEXT 槽位也可切换当前球。',
  'help.controls.p4': '想取消发射，把手指滑到发射器下方再松开。',

  'error.title': '发生临时错误',
  'error.body': '请刷新页面。如果问题持续，可以清除已保存进度后刷新。',
  'error.reload': '刷新',
  'error.resetReload': '清除进度并刷新',
};

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = { ko, en, ja, zh };

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/**
 * 브라우저 언어 후보 배열에서 지원 언어를 판별한다.
 * 알 수 없는 언어뿐이면 기본값 'en'을 반환한다.
 */
export function detectLocale(candidates: readonly string[]): Locale {
  for (const raw of candidates) {
    if (!raw) continue;
    const code = raw.trim().toLowerCase().split(/[-_]/)[0];
    if (code === 'ko') return 'ko';
    if (code === 'en') return 'en';
    if (code === 'ja') return 'ja';
    if (code === 'zh') return 'zh';
  }
  return 'en';
}

export function formatMessage(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  );
}

export function translate(
  locale: Locale,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  return formatMessage(MESSAGES[locale][key], params);
}

function readInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    /* 저장소 접근 불가 환경은 브라우저 언어 감지로 진행 */
  }
  if (typeof navigator !== 'undefined') {
    const list =
      navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : [];
    return detectLocale(list);
  }
  return 'en';
}

function syncDocument(locale: Locale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  document.title = MESSAGES[locale]['app.title'];
}

let currentLocale: Locale = readInitialLocale();
syncDocument(currentLocale);

const listeners = new Set<() => void>();

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(next: Locale): void {
  if (next === currentLocale) return;
  currentLocale = next;
  try {
    localStorage.setItem(LOCALE_KEY, next);
  } catch {
    /* 저장소 접근 불가 환경에서도 메모리 상태는 유지한다 */
  }
  syncDocument(next);
  for (const fn of listeners) fn();
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function t(key: MessageKey, params?: Record<string, string | number>): string {
  return translate(currentLocale, key, params);
}

export function useI18n() {
  const locale = useSyncExternalStore(subscribeLocale, getLocale, () => 'en' as Locale);
  const tr = useCallback(
    (key: MessageKey, params?: Record<string, string | number>) =>
      translate(locale, key, params),
    [locale],
  );
  return { locale, setLocale, t: tr };
}
