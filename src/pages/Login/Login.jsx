import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase/firebase";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email, password);
      if (location.state?.next) navigate("/welcome", { state: { next: location.state.next } });
      else navigate("/welcome");
    } catch (err) {
      setError("Đăng nhập thất bại. Email hoặc mật khẩu không đúng.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[100dvh] overflow-y-auto bg-[var(--app-background)] flex items-center justify-center p-6">
      <div className="ui-panel w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-2">Đăng nhập</h1>

        <p className="text-center text-gray-500 mb-8">
          Chào mừng bạn quay lại TamCam AI
        </p>

        <form onSubmit={handleLogin} className="space-y-5">
          <input
            type="email"
            placeholder="Nhập email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="ui-input"
            required
          />

          <input
            type="password"
            placeholder="Nhập mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="ui-input"
            required
          />

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="ui-button ui-button--primary w-full"
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Chưa có tài khoản?{" "}
          <Link to="/register" state={location.state} className="text-pink-500 font-semibold">
            Đăng ký
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
