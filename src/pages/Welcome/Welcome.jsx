import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuthUser } from "../../hooks/useAuthUser";
import { enterApp, hasEnteredApp, welcomeDestination } from "../../utils/welcomeSession";
import BrandContents from "../../components/brand/BrandContents";
import SlideToStart from "./SlideToStart";
import clouds from "../../assets/welcome/clouds.png";


import "./Welcome.css";

export default function Welcome() {
  const user = useAuthUser();
  const location = useLocation();
  const navigate = useNavigate();
  if (user === undefined) return <div role="status">Đang khôi phục phiên đăng nhập…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (hasEnteredApp(user.uid)) return <Navigate to={welcomeDestination(location.state?.next)} replace />;
  return (
    <main className="welcome-screen" aria-labelledby="welcome-heading" data-design-node="3:4">
      <img className="welcome-background" src={clouds} alt="" aria-hidden="true" fetchPriority="high" />
      <div className="welcome-brand" aria-label="TamCam AI"><BrandContents /></div>
      <div className="welcome-content">
        <h1 id="welcome-heading">Tấm Cám, xin chào!</h1>
        <SlideToStart onComplete={() => {
          enterApp(user.uid);
          navigate(welcomeDestination(location.state?.next), { replace: true });
        }} />
      </div>
    </main>
  );
}
