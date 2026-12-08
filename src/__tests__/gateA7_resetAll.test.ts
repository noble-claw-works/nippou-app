// gateA7: デモをリセットで保存データ（nippou.*）を全部消す（追加世帯だけ残ると「世帯はあるのに商談0件」になる）
import { describe, it, expect, beforeEach } from "vitest";
import { useAppStore } from "../store";

describe("gateA7: resetAll は nippou.* の保存データを全部消す", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("追加世帯・日報・案件の保存を消し、サイドバーの開閉は残す", () => {
    localStorage.setItem("nippou.addedHouseholds.v1", "[]");
    localStorage.setItem("nippou.reports.v1", "[]");
    localStorage.setItem("nippou.opportunities.v2", "[]");
    localStorage.setItem("nippou.renewalCases.v1", "[]");
    localStorage.setItem("nippou.sidebar.collapsed", "1");
    localStorage.setItem("other.app.key", "x");
    useAppStore.getState().resetAll();
    expect(localStorage.getItem("nippou.addedHouseholds.v1")).toBeNull();
    expect(localStorage.getItem("nippou.reports.v1")).toBeNull();
    expect(localStorage.getItem("nippou.opportunities.v2")).toBeNull();
    expect(localStorage.getItem("nippou.renewalCases.v1")).toBeNull();
    expect(localStorage.getItem("nippou.sidebar.collapsed")).toBe("1");
    expect(localStorage.getItem("other.app.key")).toBe("x");
  });
});
