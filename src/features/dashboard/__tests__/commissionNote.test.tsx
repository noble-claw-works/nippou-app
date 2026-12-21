import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CommissionTargetCard } from "../CommissionTargetCard";

describe("CommissionTargetCard 注記", () => {
  it("達成率の定義と、確定のみの対目標を明記", () => {
    render(<CommissionTargetCard scope="personal" />);
    expect(screen.getByTestId("commission-rate-note").textContent).toContain("合計（見込み含む）÷目標");
    expect(screen.getByText(/対目標 .*（確定のみ）/)).toBeTruthy();
  });
});
