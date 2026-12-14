import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { auth } from "../../firebase/firebase";
import { API_TIMEOUTS, apiRequest } from "../../services/apiClient";

function UploadButton({ file }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
  const isProductionPage =
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1";
  const isCallingLocalApi =
    apiBaseUrl.includes("localhost") || apiBaseUrl.includes("127.0.0.1");

  function getUploadErrorMessage(error) {
    const rawMessage = String(error?.message || "").trim();

    if (isProductionPage && isCallingLocalApi) {
      return "Chưa kết nối được dịch vụ xử lý tài liệu. Vui lòng thử lại sau.";
    }

    if (/failed to fetch|fetch failed|networkerror|load failed/i.test(rawMessage)) {
      return "Không kết nối được dịch vụ phân tích tài liệu. Kiểm tra kết nối mạng và thử lại.";
    }

    return rawMessage || "Không thể phân tích tài liệu.";
  }

  async function handleAnalyze() {
    if (!file) {
      return;
    }

    try {
      if (isProductionPage && isCallingLocalApi) {
        throw new Error("Production frontend is calling localhost API.");
      }

      setLoading(true);

      const formData = new FormData();
      formData.append("file", file);
      const authToken = auth.currentUser
        ? await auth.currentUser.getIdToken()
        : "";

      const { data } = await apiRequest(`${apiBaseUrl}/api/analyze-document`, {
        method: "POST",
        headers: authToken
          ? {
              Authorization: `Bearer ${authToken}`,
            }
          : undefined,
        body: formData,
        timeoutMs: API_TIMEOUTS.DOCUMENT,
        source: "upload-document",
      });


      navigate("/analysis-result", {
        state: {
          file,
          analysisData: data,
        },
      });
    } catch (error) {
      console.error("Analyze document error:", error);
      alert(getUploadErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      disabled={!file || loading}
      onClick={handleAnalyze}
      className={`
        w-full py-4 rounded-2xl font-semibold text-lg transition
        ${
          file && !loading
            ? "bg-pink-500 hover:bg-pink-600 text-white"
            : "bg-gray-200 text-gray-400 cursor-not-allowed"
        }
      `}
    >
      {loading ? "Đang gửi tài liệu..." : "Phân tích với AI"}
    </button>
  );
}

export default UploadButton;
