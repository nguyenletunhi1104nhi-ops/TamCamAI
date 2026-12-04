import { useLocation } from "react-router-dom";
import { useAuthUser } from "../../hooks/useAuthUser";
import { enterApp, welcomeDestination } from "../../utils/welcomeSession";
import Button from "../../components/Button/Button";
import clouds from "../../assets/welcome/clouds.png";
import mascot from "../../assets/welcome/mascot.png";
import circle from "../../assets/welcome/start-circle.svg";
import "./Welcome.css";

export default function Welcome() {
  const user = useAuthUser();
  const location = useLocation();
  return (
    <main className="welcome-screen" aria-labelledby="welcome-heading" data-design-node="3:4">
      <img className="welcome-background" src={clouds} alt="" aria-hidden="true" fetchPriority="high" />
      <div className="welcome-brand" aria-label="TamCam" data-design-node="3:10">
        <span className="welcome-brand-mascot" aria-hidden="true"><img src={mascot} alt="" /></span>
        <span>TamCam</span>
      </div>
      <div className="welcome-content">
        <h1 id="welcome-heading">Tấm Cám, xin chào!</h1>
        <Button to={welcomeDestination(location.state?.next)} variant="secondary"
          className="welcome-start" onClick={() => enterApp(user?.uid)}>
          <span className="welcome-start-icon" aria-hidden="true">
            <img className="welcome-start-circle" src={circle} alt="" />
            <img className="welcome-start-mascot" src={mascot} alt="" />
          </span>
          <span>Bắt đầu</span>
        </Button>
      </div>
    </main>
  );
}
