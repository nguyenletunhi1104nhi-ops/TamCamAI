import { Navigate, useLocation } from "react-router-dom";
import { useAuthUser } from "../hooks/useAuthUser";
import { hasEnteredApp } from "../utils/welcomeSession";

export default function WelcomeGate({ children }) {
  const user = useAuthUser();
  const location = useLocation();
  if (!user) return <div role="status">Đang khôi phục phiên đăng nhập…</div>;
  return hasEnteredApp(user.uid) ? children : <Navigate to="/welcome" replace state={{ next: `${location.pathname}${location.search}${location.hash}` }} />;
}
