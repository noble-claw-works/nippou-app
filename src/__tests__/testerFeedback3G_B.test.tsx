// testerFeedback3G_B.test.tsx — テスター第3回 G1/G3/G5/G6(世帯員側)
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { INITIAL_INSURANCE_COMPANIES as INSURANCE_COMPANIES } from "../data/insuranceCompanies";
import { SALES_CHANNELS, PARENT_CHANNELS } from "../data/salesChannels";
import { InsurerSelect } from "../components/common/InsurerSelect";
import { ChannelSelect } from "../pages/HouseholdBatchEntryPage/ChannelSelect";
import { createHouseholdWithHead } from "../utils/createHouseholdWithHead";
import { isPlaceholderHead, suggestHouseholdName } from "../utils/householdPlaceholder";
import { PersonsSection } from "../pages/HouseholdDetailPage/PersonsSection";
import type { Person } from "../types";

const person = (o: Partial<Person>): Person => ({
  id: "p1", householdId: "h1", name: "山田家", relation: "head", memo: "",
  createdAt: "", updatedAt: "", ...o,
});

describe("G1 保険会社マスタ", () => {
  it("FWD生命・チューリッヒ生命が生保で追加されている", () => {
    const f = INSURANCE_COMPANIES.find((c) => c.id === "ic_16");
    const z = INSURANCE_COMPANIES.find((c) => c.id === "ic_17");
    expect(f?.name).toBe("FWD生命");
    expect(z?.name).toBe("チューリッヒ生命");
    expect(f?.kind).toBe("life");
    expect(z?.kind).toBe("life");
    expect(new Set(INSURANCE_COMPANIES.map((c) => c.id)).size).toBe(INSURANCE_COMPANIES.length);
  });
  it("InsurerSelect に「その他（自由入力）」があり、選ぶと入力欄が出て名前を返す", () => {
    const onChange = vi.fn();
    render(<InsurerSelect insurer="" onChange={onChange} />);
    const sel = screen.getByRole("combobox");
    expect(screen.getByRole("option", { name: "その他（自由入力）" })).toBeTruthy();
    fireEvent.change(sel, { target: { value: "__other__" } });
    const input = screen.getByLabelText("保険会社名（自由入力）");
    fireEvent.change(input, { target: { value: "テスト共済" } });
    expect(onChange).toHaveBeenLastCalledWith({ insurer: "テスト共済", insurerId: undefined });
  });
  it("マスタ外の既存名は「その他」＋入力欄で保持される", () => {
    render(<InsurerSelect insurer="謎の会社" onChange={() => {}} />);
    expect((screen.getByLabelText("保険会社名（自由入力）") as HTMLInputElement).value).toBe("謎の会社");
  });
});

describe("G3 チャネル", () => {
  it("既存顧客・その他が親チャネルとして存在", () => {
    expect(PARENT_CHANNELS.map((c) => c.id)).toEqual(expect.arrayContaining(["ch_existing", "ch_other"]));
    expect(SALES_CHANNELS.filter((c) => c.parentId === "ch_other")).toHaveLength(0);
  });
  it("「その他」選択で自由入力が出て onChange(ch_other, text)", () => {
    const onChange = vi.fn();
    const { rerender } = render(<ChannelSelect channelId={undefined} onChange={onChange} />);
    fireEvent.change(screen.getAllByRole("combobox")[0], { target: { value: "ch_other" } });
    expect(onChange).toHaveBeenLastCalledWith("ch_other", "");
    rerender(<ChannelSelect channelId="ch_other" otherText="" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("チャネル（自由入力）"), { target: { value: "展示会" } });
    expect(onChange).toHaveBeenLastCalledWith("ch_other", "展示会");
  });
});

describe("G5 世帯主分離", () => {
  const mk = () => {
    const addCustomer = vi.fn(() => ({ id: "h1" }));
    const addPerson = vi.fn(() => ({ id: "p1" }));
    const updateCustomer = vi.fn();
    return { deps: { addCustomer, addPerson, updateCustomer } as never, addCustomer, addPerson, updateCustomer };
  };
  const base = { type: "individual" as const, primaryUserId: "u1" };
  it("headName 指定で人名≠世帯名", () => {
    const m = mk();
    createHouseholdWithHead(m.deps, { ...base, name: "山田家", headName: "山田 太郎" });
    expect(m.addCustomer.mock.calls[0][0].name).toBe("山田家");
    expect(m.addPerson.mock.calls[0][1].name).toBe("山田 太郎");
  });
  it("headName 空で person 0 件", () => {
    const m = mk();
    const id = createHouseholdWithHead(m.deps, { ...base, name: "ABC商事", headName: "  " });
    expect(id).toBe("h1");
    expect(m.addPerson).not.toHaveBeenCalled();
    expect(m.updateCustomer).not.toHaveBeenCalled();
  });
  it("世帯名空なら姓+家を補完", () => {
    const m = mk();
    createHouseholdWithHead(m.deps, { ...base, name: "", headName: "山田 太郎" });
    expect(m.addCustomer.mock.calls[0][0].name).toBe("山田家");
    expect(suggestHouseholdName("田中太郎")).toBe("田中太郎家");
    expect(suggestHouseholdName("")).toBe("");
  });
  it("headName 未指定は旧挙動（世帯名=世帯主名）", () => {
    const m = mk();
    createHouseholdWithHead(m.deps, { ...base, name: "山田 太郎" });
    expect(m.addPerson.mock.calls[0][1].name).toBe("山田 太郎");
  });
  it("isPlaceholderHead 判定", () => {
    const hh = { name: "山田家" };
    expect(isPlaceholderHead(person({}), hh)).toBe(true);
    expect(isPlaceholderHead(person({ kana: "ヤマダ" }), hh)).toBe(false);
    expect(isPlaceholderHead(person({ birthDate: "1980-01-01" }), hh)).toBe(false);
    expect(isPlaceholderHead(person({ name: "山田 太郎" }), hh)).toBe(false);
    expect(isPlaceholderHead(person({ relation: "spouse" }), hh)).toBe(false);
  });
  it("仮世帯主バナーから改名（id維持の onRename）", () => {
    const onRename = vi.fn();
    render(
      <PersonsSection persons={[person({})]} household={{ name: "山田家" }} onRename={onRename}
        onAdd={() => {}} onEdit={() => {}} onDelete={() => {}} />,
    );
    expect(screen.getByRole("status").textContent).toContain("仮の世帯主");
    fireEvent.change(screen.getByLabelText("世帯主の氏名"), { target: { value: "山田 太郎" } });
    fireEvent.click(screen.getByText("氏名を入力"));
    expect(onRename).toHaveBeenCalledWith("p1", "山田 太郎");
  });
});

describe("G6 世帯員の契約者", () => {
  it("isContractor / contractorIds で契約者バッジ", () => {
    render(
      <PersonsSection
        persons={[person({ id: "a", name: "A", relation: "spouse", isContractor: true }), person({ id: "b", name: "B", relation: "child" }), person({ id: "c", name: "C", relation: "child" })]}
        contractorIds={new Set(["b"])}
        onAdd={() => {}} onEdit={() => {}} onDelete={() => {}} />,
    );
    expect(screen.getAllByText("契約者")).toHaveLength(2);
  });
});

