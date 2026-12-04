import { useLocation, useNavigate } from "react-router-dom";
import { useAuthUser } from "../../hooks/useAuthUser";
import { enterApp, welcomeDestination } from "../../utils/welcomeSession";
import BrandContents from "../../components/brand/BrandContents";
import SlideToStart from "./SlideToStart";
import clouds from "../../assets/welcome/clouds.png";


import "./Welcome.css";

export default function Welcome() {
  const user = useAuthUser();
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <main className="welcome-screen" aria-labelledby="welcome-heading" data-design-node="3:4">
      <img className="welcome-background" src={clouds} alt="" aria-hidden="true" fetchPriority="high" />
      <div className="welcome-brand" aria-label="TamCam AI"><BrandContents /></div>
      <div className="welcome-content">
        <h1 id="welcome-heading">Tấm Cám, xin chào!</h1>
        <SlideToStart onComplete={() => {
          enterApp(user?.uid);
          navigate(welcomeDestination(location.state?.next), { replace: true });
        }} />
      </div>
    </main>
  );
}
