// 朱雀 8c56 不合格修正: B3a 復元ロジック / B4 スクロール先 / B4 今週件数一致 / B1a 375px カード
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { restoreScrollTop, scrollTargetTop, scrollTargetWithContext } from "../features/myWork/scrollNav";
import { splitNearContract, type NearContractRow } from "../features/myWork/model";
import { NearContractBlock } from "../features/myWork/NearContractBlock";
import { TeamProgressTable } from "../components/sales/TeamProgressTable";
import { PROGRESS_HEADERS } from "../components/sales/progressHelpers";
import { useAppStore } from "../store";

describe("[B3a] restoreScrollTop: 高さが足りない間は再試行して復元", () => {
  it("scrollHeight が育つまで rAF で再試行し、届いたら止まる", () => {
    let max = 40; // 描画前はここまでしかスクロールできない
    const el = { _t: 0, get scrollTop() { return this._t; }, set scrollTop(v: number) { this._t = Math.min(v, max); } } as unknown as HTMLElement;
    const q: Array<() => void> = [];
    let t = 0;
    const onDone = vi.fn();
    restoreScrollTop(() => el, 600, { raf: (cb) => (q.push(cb), q.length), caf: () => {}, now: () => t, onDone });
    expect(el.scrollTop).toBe(40);
    expect(onDone).not.toHaveBeenCalled();
    t = 100; q.shift()!();
    expect(el.scrollTop).toBe(40);
    max = 2000; t = 200; q.shift()!();
    expect(el.scrollTop).toBe(600);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(q.length).toBe(0);
  });
  it("約1秒で諦める", () => {
    const el = { scrollTop: 0 } as HTMLElement;
    Object.defineProperty(el, "scrollTop", { get: () => 0, set: () => {} });
    const q: Array<() => void> = [];
    let t = 0;
    const onDone = vi.fn();
    restoreScrollTop(() => el, 600, { raf: (cb) => (q.push(cb), q.length), caf: () => {}, now: () => t, onDone });
    t = 1001; q.shift()!();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(q.length).toBe(0);
  });
  it("0 は何もしない", () => {
    const onDone = vi.fn();
    restoreScrollTop(() => null, 0, { onDone });
    expect(onDone).toHaveBeenCalled();
  });
});

describe("[B4] scrollTargetTop: 見出しがコンテナ上端から見える位置に来る", () => {
  it("見出しが上端より上（-61）でも top>=0 になる", () => {
    // コンテナ上端 100・見出し 39（= -61 相当）・現在 scrollTop 500 → 500+39-100-12 = 427、移動後の見出し位置 = 12
    const top = scrollTargetTop(500, 39, 100);
    expect(top).toBe(427);
    expect(39 - 100 + 500 - top).toBe(12);
  });
  it("負にならない", () => expect(scrollTargetTop(0, 10, 100)).toBe(0));
});

describe("scrollTargetWithContext: 欄見出し＋小見出しの項目を同時に見せる", () => {
  // コンテナ上端100・高さ600、scrollTop 0、欄見出し 400、小見出し 440、その項目の下端 500
  it("収まるなら欄見出しが上端+余白（>=8）に来て、項目も画面内", () => {
    const top = scrollTargetWithContext(0, 440, 500, 100, 600, 400);
    expect(400 - 100 - top).toBeGreaterThanOrEqual(8);
    expect(500 - top - 100).toBeLessThanOrEqual(600);
  });
  it("離れていて収まらないなら小見出しを上端+余白に置く", () => {
    const top = scrollTargetWithContext(0, 1400, 1460, 100, 600, 400);
    expect(top).toBe(scrollTargetTop(0, 1400, 100));
    expect(1400 - top - 100).toBe(12);
  });
  it("欄見出しが無ければ従来どおり", () => expect(scrollTargetWithContext(0, 440, 500, 100, 600, null)).toBe(scrollTargetTop(0, 440, 100)));
});

const mk = (i: number, inThisWeek: boolean): NearContractRow => ({
  key: `k${i}`, oppId: "o", oppTitle: "t", householdName: "h", productName: `p${i}`, date: "2026-12-23", daysLeft: i,
  inThisWeek, monthlyPremium: 1000, confidence: undefined as never, tasksOpen: 0, tasksTotal: 0,
});

describe("[B4 D-1/D-2] 今週件数はカードと小見出しで一致", () => {
  const rows = [mk(1, true), mk(2, true), mk(3, true), mk(4, false), mk(5, false), mk(6, false)];
  it("splitNearContract が今週/来週以降に分ける", () => {
    const s = splitNearContract(rows);
    expect([s.thisWeek.length, s.later.length]).toEqual([3, 3]);
  });
  it("欄は14日以内の全6件、小見出しは今週3件・来週以降3件、定義文あり", () => {
    render(<MemoryRouter><NearContractBlock rows={rows} /></MemoryRouter>);
    expect(screen.getAllByTestId("mw-near-row")).toHaveLength(6);
    expect(screen.getByTestId("mw-near-week-count").textContent).toBe("3件");
    expect(screen.getByTestId("mw-near-later-count").textContent).toBe("3件");
    expect(screen.getByTestId("mw-near").textContent).toContain("今日から14日以内");
  });
});

describe("[B1a D-3] 375px のチーム別はカードで全項目を表示", () => {
  const orig = window.matchMedia;
  beforeEach(() => useAppStore.setState({ currentRole: "manager", currentUserId: "u1" }));
  afterEach(() => { window.matchMedia = orig; });
  const teams = () => useAppStore.getState().teams;
  it("640px 未満: カード（表なし）に 順位・チーム名・進捗・目標・確定・合計(見込有)", () => {
    window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} })) as never;
    const { container } = render(<MemoryRouter><TeamProgressTable teams={teams()} periodType="quarterly" period="2026-Q3" /></MemoryRouter>);
    expect(container.querySelector("table")).toBeNull();
    const first = screen.getAllByTestId(/^team-row-/)[0];
    for (const label of ["#1", "目標進捗", "目標", "確定", "合計(見込有)"]) expect(first.textContent).toContain(label);
    expect(first.textContent).toMatch(/¥[\d,]+/);
    expect(first.querySelector('[data-testid="progress-rate"]')).toBeTruthy();
    expect(PROGRESS_HEADERS).toContain("合計(見込有)");
  });
  it("640px 以上: 従来どおり 6 列の表（hidden 列なし）", () => {
    const { container } = render(<MemoryRouter><TeamProgressTable teams={teams()} periodType="quarterly" period="2026-Q3" /></MemoryRouter>);
    expect(container.querySelectorAll("thead th")).toHaveLength(6);
    expect(container.querySelector("th.hidden")).toBeNull();
  });
  it("カードを押すとチームページへ遷移する", () => {
    window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} })) as never;
    render(<MemoryRouter><TeamProgressTable teams={teams()} periodType="quarterly" period="2026-Q3" /></MemoryRouter>);
    const links = screen.getAllByRole("link");
    expect(links[0].getAttribute("href")).toContain("tab=team");
    fireEvent.click(screen.getAllByTestId(/^team-row-/)[0]);
  });
});
