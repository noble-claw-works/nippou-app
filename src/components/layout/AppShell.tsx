import { useState, useRef, useEffect, useCallback, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  Search,
  BarChart3,
  Users,
  FileText,
  Settings,
  ShieldCheck,
  ChevronDown,
  RefreshCw,
  Menu,
  X as XIcon,
  LogOut,
  Handshake,
  ClipboardList,
  CalendarClock,
} from "lucide-react";
import { useAppStore } from "../../store";
import { ROLE_LABELS, ROLE_DEMO_USERS } from "../../utils";
import type { Role } from "../../types";
import { NotificationBell } from "../notifications/NotificationBell";
import { Sidebar } from "./Sidebar";
import { useEscapeClose } from "./useEscapeClose";
import { focusOutClose } from "./focusOutClose";

const SIDEBAR_COLLAPSED_KEY = "nippou.sidebar.collapsed";

function readSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

// IA-5: メニュー順序 ①ダッシュボード ②商談一覧 ③顧客一覧 ④日報 ⑤設定
// IA-1: 営業実績はダッシュボード配下タブへ統合（単独項目削除）
// IA-2: カレンダーは日報配下タブへ統合（単独項目削除）
// IA-3: 世帯・契約は顧客一覧配下タブへ統合（単独項目削除）
// IA-4: 検索はヘッダへ移動（単独項目削除）
const NAV_ITEMS = [
  {
    to: "/dashboard",
    icon: BarChart3,
    label: "ダッシュボード",
    roles: ["general", "manager", "executive", "admin"],
  },
  {
    to: "/opportunities",
    icon: Handshake,
    label: "商談一覧",
    roles: ["general", "manager", "executive", "admin"],
  },
  {
    to: "/customers",
    icon: Users,
    label: "顧客一覧",
    roles: ["general", "manager", "executive", "admin"],
  },
  {
    to: "/renewals",
    icon: CalendarClock,
    label: "損保更新",
    roles: ["general", "manager", "executive", "admin"],
  },
  {
    to: "/nippou",
    icon: Home,
    label: "日報",
    roles: ["general", "manager", "executive", "admin"],
  },
  {
    to: "/settings",
    icon: Settings,
    label: "設定",
    roles: ["general", "manager", "executive", "admin"],
  },
  // ロール限定項目（当面残す）
  {
    to: "/report-admin",
    icon: ClipboardList,
    label: "日報管理",
    roles: ["manager", "executive"],
  },
  { to: "/templates", icon: FileText, label: "テンプレート", roles: ["admin"] },
  {
    to: "/admin",
    icon: ShieldCheck,
    label: "管理",
    roles: ["admin", "executive"],
  },
];

const ROLES: Role[] = ["general", "manager", "executive", "admin"];

export function AppShell({ children }: { children: ReactNode }) {
  const { currentRole, setRole, addToast, resetAll, logout } = useAppStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const roleButtonRef = useRef<HTMLButtonElement>(null);
  const closeRoleMenu = useCallback(() => setMenuOpen(false), []);
  useEscapeClose(menuOpen, closeRoleMenu, roleButtonRef);
  const [sidebarCollapsed, setSidebarCollapsed] =
    useState(readSidebarCollapsed);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SIDEBAR_COLLAPSED_KEY,
        sidebarCollapsed ? "1" : "0",
      );
    } catch {
      /* ignore persistence failures */
    }
  }, [sidebarCollapsed]);
  const [headerQuery, setHeaderQuery] = useState("");
  const headerInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppStore((s) =>
    s.users.find((u) => u.id === s.currentUserId),
  );

  const handleLogout = () => {
    logout();
    addToast({ type: "info", message: "ログアウトしました" });
    setMenuOpen(false);
    navigate("/login", { replace: true });
  };

  const handleRoleChange = (role: Role) => {
    setRole(role);
    addToast({
      type: "info",
      message: `ロールを切り替えました: ${ROLE_LABELS[role]} (${ROLE_DEMO_USERS[role]})`,
    });
    setMenuOpen(false);
    navigate("/dashboard");
  };

  const visibleNav = NAV_ITEMS.filter((n) =>
    (n.roles as Role[]).includes(currentRole),
  );

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar (PC) */}
      <Sidebar
        items={visibleNav}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((c) => !c)}
      />

      {/* Mobile Nav Drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-4 py-4 border-b">
              <span className="font-bold">📋 305-hrl-nippou-app</span>
              <button onClick={() => setMobileNavOpen(false)}>
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-2 py-3 space-y-0.5">
              {visibleNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileNavOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm ${
                      isActive
                        ? "bg-blue-50 text-blue-700 font-medium"
                        : "text-gray-600"
                    }`
                  }
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 flex-shrink-0 z-30">
          <button
            className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100"
            onClick={() => setMobileNavOpen(true)}
          >
            <Menu className="w-5 h-5 text-gray-600" />
          </button>

          {/* IA-4: ヘッダ検索窓 */}
          <form
            className="flex-1 mx-3 hidden sm:flex items-center max-w-sm"
            onSubmit={(e) => {
              e.preventDefault();
              const q = headerQuery.trim();
              if (q) {
                // W6i (r11m d): 商談一覧から検索したときは「案件」タブで開く
                // W6j: 検索画面から再検索したときは、いまの URL のタブを引き継ぐ
                const curTab = location.pathname.startsWith("/search") ? new URLSearchParams(location.search).get("tab") : null;
                const tabParam = location.pathname.startsWith("/opportunities") ? "&tab=opportunities" : curTab ? `&tab=${curTab}` : "";
                navigate(`/search?q=${encodeURIComponent(q)}${tabParam}`);
              } else {
                navigate("/search");
              }
              setHeaderQuery("");
              headerInputRef.current?.blur();
            }}
          >
            <div className="relative w-full">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
              <input
                ref={headerInputRef}
                type="search"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                aria-label="日報・案件・顧客を検索"
                placeholder="日報・案件・顧客を検索（Enter）"
                className="w-full pl-8 pr-3 py-1.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 placeholder:text-gray-400"
              />
            </div>
          </form>

          {/* Notification Bell */}
          <NotificationBell />

          {/* Role Switcher */}
          <div className="relative" onBlur={focusOutClose(() => setMenuOpen(false))}>
            <button
              ref={roleButtonRef}
              aria-haspopup="true"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-lg text-sm hover:bg-blue-100 transition-colors max-w-[200px] sm:max-w-none"
            >
              <span className="font-medium text-blue-700 truncate">
                {ROLE_LABELS[currentRole]}
              </span>
              <span className="text-gray-600 text-xs truncate hidden sm:inline">
                {user?.name}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-blue-500" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-200 z-50 py-1">
                {ROLES.map((role) => (
                  <button
                    key={role}
                    onClick={() => handleRoleChange(role)}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${currentRole === role ? "text-blue-700 font-medium" : "text-gray-700"}`}
                  >
                    {ROLE_LABELS[role]}{" "}
                    <span className="text-gray-400 text-xs ml-1">
                      ({ROLE_DEMO_USERS[role]})
                    </span>
                  </button>
                ))}
                <hr className="my-1 border-gray-100" />
                {user && (
                  <div className="px-4 py-2 text-xs text-gray-500">
                    <span className="block">ログイン中:</span>
                    <span className="block font-medium text-gray-800 truncate">
                      {user.name}
                    </span>
                    <span className="block text-[10px] truncate">
                      {user.email}
                    </span>
                  </div>
                )}
                <button
                  onClick={() => {
                    if (
                      !window.confirm(
                        "デモをリセットすると、追加・変更したデータ（世帯・案件・日報など）がすべて消えて初期状態に戻ります。よろしいですか？",
                      )
                    )
                      return;
                    resetAll();
                    addToast({
                      type: "info",
                      message: "デモをリセットしました",
                    });
                    setMenuOpen(false);
                    navigate("/login", { replace: true });
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 flex items-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> デモをリセット
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                >
                  <LogOut className="w-3.5 h-3.5" /> ログアウト
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto">{children}</main>

        {/* Mobile Bottom Nav */}
        <nav className="lg:hidden bg-white border-t border-gray-200 flex">
          {visibleNav.slice(0, 4).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center py-2 text-xs ${isActive ? "text-blue-600" : "text-gray-500"}`
              }
            >
              <item.icon className="w-5 h-5 mb-0.5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
