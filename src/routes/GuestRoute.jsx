import { Navigate } from "react-router-dom";
import { useAuthUser } from "../hooks/useAuthUser";
import { hasEnteredApp } from "../utils/welcomeSession";

export default function GuestRoute({ children }) {
  const user = useAuthUser();
  if (user === undefined) {
    return <div role="status" className="flex h-[100dvh] items-center justify-center text-sm text-gray-500">Đang khôi phục phiên đăng nhập…</div>;
  }
  return user ? <Navigate to={hasEnteredApp(user.uid) ? "/dashboard" : "/welcome"} replace /> : children;
}
