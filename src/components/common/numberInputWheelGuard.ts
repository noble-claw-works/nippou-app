// F4: type=number 入力欄はスクロール(ホイール)で値が増減してしまうため、フォーカス中のホイール操作で blur する。
// 全 number input に共通で効かせるため、document に 1 回だけ capture リスナーを張る（新規 input も自動対応）。

export function handleNumberInputWheel(e: Event): void {
  const t = e.target;
  if (
    typeof HTMLInputElement !== 'undefined' &&
    t instanceof HTMLInputElement &&
    t.type === 'number' &&
    document.activeElement === t
  ) {
    t.blur();
  }
}

/** アプリ起動時に 1 回呼ぶ。戻り値は解除関数 */
export function installNumberInputWheelGuard(): () => void {
  document.addEventListener('wheel', handleNumberInputWheel, { capture: true, passive: true });
  return () => document.removeEventListener('wheel', handleNumberInputWheel, { capture: true });
}
