import Sidebar from "../components/Sidebar/Sidebar";
import Header from "../components/Header/Header";
import { Outlet, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";

function MainLayout() {
  const isChat = useLocation().pathname === "/chat";
  const shellRef = useRef(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!isChat || !viewport) return;
    const resize = () => { if (Math.abs(viewport.scale - 1) < .05) shellRef.current?.style.setProperty("--chat-viewport-height", `${viewport.height}px`); };
    resize(); viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, [isChat]);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => { if (media.matches) setMenuOpen(false); };
    media.addEventListener("change", closeOnDesktop);
    return () => media.removeEventListener("change", closeOnDesktop);
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    document.querySelector("#app-navigation button")?.focus();
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        document.getElementById("app-menu-toggle")?.focus();
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);
  return (
    <div ref={shellRef} className={`app-shell${isChat ? " app-shell--chat" : ""}`}>
      {menuOpen && <button type="button" aria-label="Đóng menu điều hướng" tabIndex={-1} className="app-nav-overlay" onClick={() => setMenuOpen(false)} />}
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="app-main" inert={menuOpen || undefined}>
          <Header menuOpen={menuOpen} onToggleMenu={() => setMenuOpen(true)} />
          <div className="app-content">
            <Outlet />
          </div>
      </main>
    </div>
  );
}

export default MainLayout;
