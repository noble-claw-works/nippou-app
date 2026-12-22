// マイワーク 案B: スクロール復元・サマリー移動・欄名一致・文字色 4.5:1
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { readFileSync } from "node:fs";
import { DashboardWithPerfPage } from "../pages/DashboardWithPerfPage";
import { useAppStore } from "../store";

const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <DashboardWithPerfPage />
    </MemoryRouter>,
  );
const scroller = () => screen.getByTestId("my-work-page").closest(".overflow-auto") as HTMLElement;

afterEach(() => vi.useRealTimers());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  sessionStorage.clear();
  useAppStore.setState({ currentRole: "general", currentUserId: "u1" });
});

describe("[S3] スクロール位置の復元", () => {
  it("スクロールすると保存され、タブ切替で戻ると復元される", () => {
    open("/dashboard?tab=mywork");
    scroller().scrollTop = 600;
    fireEvent.scroll(scroller());
    act(() => void vi.advanceTimersByTime(200));
    expect(sessionStorage.getItem("mywork-scroll-top")).toBe("600");
    fireEvent.click(screen.getByRole("button", { name: "ダッシュボード" }));
    fireEvent.click(screen.getByRole("button", { name: "マイワーク" }));
    expect(scroller().scrollTop).toBe(600);
  });

  it("再マウント（案件詳細から戻る相当）で復元される", () => {
    sessionStorage.setItem("mywork-scroll-top", "600");
    open("/dashboard?tab=mywork");
    expect(scroller().scrollTop).toBe(600);
  });

  it("予定欄のリンクを押す直前の自動スクロール（scrollIntoView 相当）では保存位置を上書きしない", () => {
    open("/dashboard?tab=mywork");
    scroller().scrollTop = 600;
    fireEvent.scroll(scroller());
    act(() => void vi.advanceTimersByTime(200));
    // クリック直前に予定欄リンクへ自動スクロール → すぐ pointerdown
    scroller().scrollTop = 40;
    fireEvent.scroll(scroller());
    const link = screen.getAllByRole("link").find((a) => a.getAttribute("href")?.startsWith("/opportunities/"))!;
    fireEvent.pointerDown(link);
    act(() => void vi.advanceTimersByTime(300));
    expect(sessionStorage.getItem("mywork-scroll-top")).toBe("600");
  });

  it("マイワーク以外のタブのスクロールは保存しない", () => {
    open("/dashboard");
    const el = screen.getByRole("navigation").parentElement!.nextElementSibling as HTMLElement;
    el.scrollTop = 300;
    fireEvent.scroll(el);
    expect(sessionStorage.getItem("mywork-scroll-top")).toBeNull();
  });
});

describe("[S3] サマリーカードの移動先", () => {
  const cases: Array<[string, string]> = [
    ["appointmentsToday", "mw-schedule-heading"],
    ["overdueTasks", "mw-tasks-overdue-heading"],
    ["todayTasks", "mw-tasks-today-heading"],
    ["contractsThisWeek", "mw-near-week-heading"],
    ["followWaiting", "mw-stalled-heading"],
  ];
  it.each(cases)("%s を押すと %s にフォーカスが移る", (key, headingId) => {
    open("/dashboard?tab=mywork");
    fireEvent.click(screen.getByTestId(`mw-summary-${key}`));
    expect(document.activeElement?.id).toBe(headingId);
  });

  it("「まとめ」見出しがあり、カードは pointer カーソル", () => {
    open("/dashboard?tab=mywork");
    expect(screen.getByRole("heading", { name: "まとめ" })).toBeTruthy();
    expect(screen.getByTestId("mw-summary-overdueTasks").className).toContain("cursor-pointer");
  });
});

describe("[S3] カード名と欄名・件数の一致", () => {
  it("カード「止まっている案件」と欄名が一致し、件数も一致", () => {
    open("/dashboard?tab=mywork");
    const card = screen.getByTestId("mw-summary-followWaiting");
    expect(card.textContent).toContain("止まっている案件");
    const h = document.getElementById("mw-stalled-heading")!;
    expect(h.textContent).toContain("止まっている案件");
    expect(h.textContent).toContain(`${screen.getByTestId("mw-summary-followWaiting-n").textContent}件`);
  });
});

// --- 文字色: Tailwind 色 → 比（白 / 各背景）
const HEX: Record<string, string> = {
  "gray-50": "f9fafb", "gray-100": "f3f4f6", "gray-200": "e5e7eb", "gray-500": "6b7280", "gray-600": "4b5563", "gray-700": "374151",
  "gray-800": "1f2937", "white": "ffffff", "blue-50": "eff6ff", "blue-600": "2563eb", "blue-700": "1d4ed8", "red-600": "dc2626",
  "amber-700": "b45309", "emerald-50": "ecfdf5", "emerald-700": "047857", "purple-50": "faf5ff", "purple-700": "7e22ce",
};
const lum = (h: string) => {
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(HEX[a]), lum(HEX[b])].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe("[色] マイワークの文字色は 4.5:1 以上", () => {
  const pairs: Array<[string, string]> = [
    ["gray-600", "white"], ["gray-600", "gray-50"], ["gray-600", "gray-100"], ["gray-700", "gray-200"], ["gray-700", "gray-50"],
    ["blue-600", "white"], ["blue-700", "blue-50"], ["red-600", "white"], ["amber-700", "white"], ["emerald-700", "white"],
    ["emerald-700", "emerald-50"], ["purple-700", "white"], ["purple-700", "purple-50"], ["gray-800", "white"],
  ];
  it.each(pairs)("%s on %s", (fg, bg) => expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5));

  it("マイワークのソースに 4.5:1 未満の文字色（gray-300/400・amber-600・opacity）が残っていない", () => {
    const dir = `${process.cwd()}/src/features/myWork/`;
    const files = ["MyWorkPage", "SummaryBand", "MyWorkBlock", "ScheduleBlock", "TaskBlock", "StalledBlock", "NearContractBlock", "MonthBlock"];
    for (const f of files) {
      const src = readFileSync(`${dir}${f}.tsx`, "utf8");
      expect(src, f).not.toMatch(/text-(gray-[1-4]00|amber-[1-6]00)|opacity-\d+/);
    }
  });

  it("終了済み予定は「終了」表示が残り、薄色（opacity）ではない", () => {
    open("/dashboard?tab=mywork");
    const past = screen.getAllByTestId("mw-appt").filter((e) => e.getAttribute("data-past") === "true");
    for (const p of past) {
      expect(p.className).not.toContain("opacity");
      expect(p.textContent).toContain("終了");
    }
  });
});
