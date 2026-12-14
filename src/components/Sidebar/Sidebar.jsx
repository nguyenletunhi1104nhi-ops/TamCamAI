import { NavLink, Link, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { LayoutDashboard, ListTodo, CalendarDays, FileUp, MessageCircle, ChartNoAxesCombined, UserRound, UsersRound, Plus, LogOut, Settings, Activity, X } from "lucide-react";
import { auth } from "../../firebase/firebase";
import BrandContents from "../brand/BrandContents";
import { leaveApp } from "../../utils/welcomeSession";
import Button from "../Button/Button";
import { WORKSPACES_ENABLED } from "../../services/workspaceApi";

const menus = [
  { name: "Tổng quan", path: "/dashboard", Icon: LayoutDashboard },
  { name: "Công việc", path: "/tasks", Icon: ListTodo },
  { name: "Lịch", path: "/calendar", Icon: CalendarDays },
  { name: "Tài liệu", path: "/upload", Icon: FileUp },
  { name: "Trò chuyện AI", path: "/chat", Icon: MessageCircle },
  { name: "Thống kê", path: "/analytics", Icon: ChartNoAxesCombined },
  { name: "Hồ sơ", path: "/profile", Icon: UserRound },
  { name: "Cài đặt", path: "/settings", Icon: Settings },
  { name: "Tình trạng hệ thống", path: "/health", Icon: Activity },
];

export default function Sidebar({ open = false, onClose }) {
  const navigate = useNavigate();
  async function handleLogout() {
    const userId = auth.currentUser?.uid;
    try { await signOut(auth); leaveApp(userId); onClose?.(); navigate("/login"); }
    catch (error) { console.error("Logout error:", error); }
  }
  return (
    <aside id="app-navigation" aria-label="Điều hướng chính" className={`app-sidebar ${open ? "app-sidebar--open" : ""}`}>
      <Button iconOnly variant="secondary" className="app-sidebar-close" aria-label="Đóng menu" onClick={onClose}><X size={18} /></Button>
      <Link to="/dashboard" onClick={onClose} className="app-brand">
        <BrandContents />
      </Link>
      <Button to="/create-task" onClick={onClose}><Plus size={18} />Tạo công việc</Button>
      <nav aria-label="Các trang" className="app-nav">
        {WORKSPACES_ENABLED && <NavLink to="/workspaces" onClick={onClose} className={({ isActive }) => `app-nav__link ${isActive ? "app-nav__link--active" : ""}`}><UsersRound size={19} strokeWidth={1.8} />Nhóm học tập</NavLink>}
        {menus.map(({ name, path, Icon }) => <NavLink key={path} to={path} onClick={onClose}
          className={({ isActive }) => `app-nav__link ${isActive ? "app-nav__link--active" : ""}`}>
          <Icon size={19} strokeWidth={1.8} /><span>{name}</span>
        </NavLink>)}
      </nav>
      <div className="app-sidebar__footer">
        <div className="rounded-xl bg-gray-50 p-4">
          <p className="text-sm font-semibold">Một chút tiến bộ mỗi ngày</p>
          <p className="text-xs text-gray-500 mt-1 leading-5">Cùng TamCam sắp xếp việc học và công việc của bạn.</p>
          <Link to="/chat" onClick={onClose} className="inline-flex items-center gap-2 mt-3 text-sm font-semibold text-pink-700">Trò chuyện với AI <MessageCircle size={16} /></Link>
        </div>
        <button type="button" onClick={handleLogout} className="app-nav__link"><LogOut size={19} strokeWidth={1.8} />Đăng xuất</button>
      </div>
    </aside>
  );
}
