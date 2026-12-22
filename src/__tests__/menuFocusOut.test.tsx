// メニュー（通知ベル・ロール）はフォーカスが外へ出たら閉じる／内側移動・Esc は従来どおり
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { NotificationBell } from "../components/notifications/NotificationBell";
import { AppShell } from "../components/layout/AppShell";
import { useAppStore } from "../store";

describe("[B2-2] 通知ベル: フォーカスが外へ出たら閉じる", () => {
  const setup = () =>
    render(
      <MemoryRouter>
        <NotificationBell />
        <button>外のボタン</button>
      </MemoryRouter>,
    );

  it("メニュー外へフォーカスが移ると閉じる", () => {
    setup();
    const bell = screen.getByRole("button", { name: "通知" });
    fireEvent.click(bell);
    expect(bell.getAttribute("aria-expanded")).toBe("true");
    fireEvent.blur(screen.getByRole("button", { name: "すべて既読" }), { relatedTarget: screen.getByText("外のボタン") });
    expect(bell.getAttribute("aria-expanded")).toBe("false");
  });

  it("メニュー内の移動では閉じない", () => {
    setup();
    const bell = screen.getByRole("button", { name: "通知" });
    fireEvent.click(bell);
    fireEvent.blur(bell, { relatedTarget: screen.getByRole("button", { name: "すべて既読" }) });
    expect(bell.getAttribute("aria-expanded")).toBe("true");
  });

  it("Esc で閉じてフォーカスがボタンへ戻る", () => {
    setup();
    const bell = screen.getByRole("button", { name: "通知" });
    fireEvent.click(bell);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(bell.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(bell);
  });
});

describe("[B2-2] ロールメニュー: フォーカスが外へ出たら閉じる", () => {
  it("外へ出ると閉じ、内側移動では閉じない", () => {
    useAppStore.setState({ currentRole: "general", currentUserId: "u1" });
    render(
      <MemoryRouter>
        <AppShell>
          <div />
        </AppShell>
      </MemoryRouter>,
    );
    const btn = screen.getByRole("button", { name: /一般|営業/ , expanded: false });
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    fireEvent.blur(btn, { relatedTarget: screen.getByRole("button", { name: /ログアウト/ }) });
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    fireEvent.blur(screen.getByRole("button", { name: /ログアウト/ }), { relatedTarget: document.body.appendChild(document.createElement("button")) });
    expect(btn.getAttribute("aria-expanded")).toBe("false");
  });
});
