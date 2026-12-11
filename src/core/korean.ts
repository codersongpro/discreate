/* 한국어 조사 고르기 (은/는, 이/가, 을/를, 과/와) */
/** 마지막 글자에 받침이 있는지 (영문 L·M·N·R, 숫자 0·1·3·6·7·8은 받침 있는 소리) */
export const hasBatchim = (word: string): boolean => {
  const w = String(word).replace(/[\s"')\]]+$/, '');
  const ch = w.slice(-1);
  const c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 !== 0;
  if (/[lmnrLMNR]/.test(ch)) return true;
  if (/[013678]/.test(ch)) return true;
  return false;
};
const PARTICLES = { 은: ['은', '는'], 이: ['이', '가'], 을: ['을', '를'], 과: ['과', '와'] } as const;
/** 조사만 돌려줌: pp('사과','을') → '를' */
export const pp = (word: string, k: keyof typeof PARTICLES) => PARTICLES[k][hasBatchim(word) ? 0 : 1];
