// W9: 活動を記録の任意の時刻欄
import { describe, it, expect, beforeEach } from "vitest";
import { format } from "date-fns";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { useAppStore } from "../store";
import { OpportunityDetailPage } from "../pages/OpportunityDetailPage";
import { initForm } from "../pages/opportunityReport/helpers";
import {
  nextFreeSlot,
  validateActivityTimes,
  resolveActivityTimes,
} from "../utils/activityTime";

beforeEach(() => {
  window.localStorage.clear();
  useAppStore.getState().resetAll();
});

const DATE = "2026-09-10";
const getOpp = () => useAppStore.getState().opportunities.find((o) => o.status === "open")!;
const nippou = (date: string) => {
  const s = useAppStore.getState();
  return s.reports.find((r) => r.userId === "u1" && r.date === date) ?? s.createReport("u1", date);
};
const nippouOf = (id: string) => useAppStore.getState().reports.find((r) => r.id === id)!;
const blockOf = (nid: string, rid: string) => nippouOf(nid).blocks.find((b) => b.sourceReportId === rid)!;
const addBlock = (nid: string, startTime: string, endTime: string, isActual = true) =>
  useAppStore.getState().addBlock(nid, {
    reportId: nid, type: "meeting", startTime, endTime, title: "朝礼", memo: "",
    isPlanned: !isActual, isActual, attachments: [],
  });
const record = (extra: Record<string, unknown> = {}, date = DATE) => {
  const created = useAppStore.getState().addOppActivityReport({
    opportunityId: getOpp().id, userId: "u1", reportDate: date,
    activityType: "visit", summary: "訪問", ...extra,
  });
  useAppStore.getState().syncOppReportToNippou(created.id);
  return created;
};

describe("W9 時刻の置き方", () => {
  it("時刻ありなら指定時刻に置き timeUnspecified=false", () => {
    const n = nippou(DATE);
    const r = record({ startTime: "14:00", endTime: "15:15" });
    const b = blockOf(n.id, r.id);
    expect([b.startTime, b.endTime, b.timeUnspecified]).toEqual(["14:00", "15:15", false]);
  });

  it("開始だけなら終了は開始+30分", () => {
    expect(resolveActivityTimes("10:00")).toEqual({ startTime: "10:00", endTime: "10:30" });
    const n = nippou(DATE);
    const r = record({ startTime: "10:00" });
    expect(blockOf(n.id, r.id).endTime).toBe("10:30");
  });

  it("時刻なしは実績列の最後のブロックの直後に置き、朝礼と重ならない", () => {
    const n = nippou(DATE);
    addBlock(n.id, "09:00", "09:30");
    addBlock(n.id, "10:00", "11:00");
    addBlock(n.id, "16:00", "17:00", false); // 予定列は数えない
    const r = record();
    const b = blockOf(n.id, r.id);
    expect([b.startTime, b.endTime, b.timeUnspecified]).toEqual(["11:00", "11:30", true]);
  });

  it("ブロックがなければ 09:00-09:30", () => {
    const n = nippou(DATE);
    const r = record();
    const b = blockOf(n.id, r.id);
    expect([b.startTime, b.endTime, b.timeUnspecified]).toEqual(["09:00", "09:30", true]);
  });

  it("24:00 を越えるなら 23:30-24:00 に寄せる", () => {
    expect(nextFreeSlot([{ endTime: "23:45", isActual: true }])).toEqual({ startTime: "23:30", endTime: "24:00" });
    expect(nextFreeSlot([{ endTime: "24:00", isActual: true }])).toEqual({ startTime: "23:30", endTime: "24:00" });
    const n = nippou(DATE);
    addBlock(n.id, "22:00", "23:50");
    const r = record();
    const b = blockOf(n.id, r.id);
    expect([b.startTime, b.endTime]).toEqual(["23:30", "24:00"]);
  });
});

describe("W9 書き直し", () => {
  it("時刻を入れて書き直すとブロックの時刻も更新される", () => {
    const n = nippou(DATE);
    const r = record();
    useAppStore.getState().updateOppActivityReport(r.id, { startTime: "13:00", endTime: "14:00" });
    useAppStore.getState().syncOppReportToNippou(r.id);
    const b = blockOf(n.id, r.id);
    expect([b.startTime, b.endTime, b.timeUnspecified]).toEqual(["13:00", "14:00", false]);
    expect(nippouOf(n.id).blocks.filter((x) => x.sourceReportId === r.id)).toHaveLength(1);
  });

  it("時刻なしのまま書き直してもブロックの時刻は動かない", () => {
    const n = nippou(DATE);
    addBlock(n.id, "09:00", "09:30");
    const r = record();
    const before = blockOf(n.id, r.id);
    addBlock(n.id, "12:00", "13:00"); // あとから遅いブロックが増えても再配置しない
    useAppStore.getState().updateOppActivityReport(r.id, { summary: "書き直し" });
    useAppStore.getState().syncOppReportToNippou(r.id);
    const after = blockOf(n.id, r.id);
    expect([after.startTime, after.endTime]).toEqual([before.startTime, before.endTime]);
    expect(after.memo).toContain("書き直し");
  });
});

describe("W9 検証", () => {
  it("終了≦開始はエラー、開始だけ・空は OK", () => {
    expect(validateActivityTimes("10:00", "10:00")).toBe("終了は開始より後にしてください");
    expect(validateActivityTimes("10:00", "09:00")).toBe("終了は開始より後にしてください");
    expect(validateActivityTimes("10:00", "10:15")).toBeNull();
    expect(validateActivityTimes("10:00", "")).toBeNull();
    expect(validateActivityTimes("", "")).toBeNull();
  });

  it("画面: 終了≦開始だと保存されずエラー文言が出る", () => {
    const opp = getOpp();
    render(
      <MemoryRouter initialEntries={[`/opportunities/${opp.id}?record=new`]}>
        <Routes><Route path="/opportunities/:id" element={<OpportunityDetailPage />} /></Routes>
      </MemoryRouter>,
    );
    const dlg = screen.getByTestId("record-activity-modal");
    fireEvent.change(dlg.querySelector("textarea")!, { target: { value: "訪問" } });
    fireEvent.change(within(dlg).getByLabelText("開始時刻"), { target: { value: "10:00" } });
    fireEvent.change(within(dlg).getByLabelText("終了時刻"), { target: { value: "09:00" } });
    expect(within(dlg).getAllByText("終了は開始より後にしてください").length).toBeGreaterThan(0);
    fireEvent.click(within(dlg).getByText("報告を保存して日報に反映"));
    expect(useAppStore.getState().oppActivityReports.filter((r) => r.opportunityId === opp.id)).toHaveLength(0);
  });
});

describe("W9 編集で時刻が戻る", () => {
  it("initForm: 保存済みの時刻を戻し、未設定は空欄", () => {
    const n = nippou(DATE);
    void n;
    const r = record({ startTime: "08:15", endTime: "09:00" });
    const f = initForm(DATE, useAppStore.getState().oppActivityReports.find((x) => x.id === r.id));
    expect([f.startTime, f.endTime]).toEqual(["08:15", "09:00"]);
    const old = record({}, "2026-09-11");
    const f2 = initForm(DATE, useAppStore.getState().oppActivityReports.find((x) => x.id === old.id));
    expect([f2.startTime, f2.endTime]).toEqual(["", ""]);
  });

  it("画面: 編集で開くと時刻入力に保存済みの値が入っている", () => {
    const opp = getOpp();
    const today = format(new Date(), "yyyy-MM-dd");
    const r = record({ startTime: "08:15", endTime: "09:00" }, today);
    render(
      <MemoryRouter initialEntries={[`/opportunities/${opp.id}?record=${r.id}`]}>
        <Routes><Route path="/opportunities/:id" element={<OpportunityDetailPage />} /></Routes>
      </MemoryRouter>,
    );
    const dlg = screen.getByTestId("record-activity-modal");
    expect((within(dlg).getByLabelText("開始時刻") as HTMLInputElement).value).toBe("08:15");
    expect((within(dlg).getByLabelText("終了時刻") as HTMLInputElement).value).toBe("09:00");
  });
});

describe("W9 承認済み日報", () => {
  it("時刻ありでも承認後に追記の印が付き、承認状態は変わらない", () => {
    const n = nippou(DATE);
    const st = useAppStore.getState();
    st.confirmPlanning(n.id); st.submitReport(n.id); st.confirmReport(n.id);
    const r = record({ startTime: "15:00", endTime: "15:30" });
    const b = blockOf(n.id, r.id);
    expect(b.appendedAfterApproval).toBeTruthy();
    expect(b.startTime).toBe("15:00");
    expect(nippouOf(n.id).status).toBe("confirmed");
  });
});
