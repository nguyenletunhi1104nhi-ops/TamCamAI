import { Link } from "react-router-dom";
export default function AISuggestionCard() {
  return (
    <section className="bg-gray-50 rounded-2xl border border-gray-200 p-5 shadow-sm">
      <h3 className="font-bold mb-3">Lên kế hoạch cùng AI</h3>
      <p className="text-sm text-gray-700 leading-6">Trao đổi với TamCam AI để sắp xếp công việc và lập lịch học từ tài liệu của bạn.</p>
      <Link to="/chat" className="ui-button ui-button--primary mt-4 inline-block">Mở Trò chuyện AI</Link>
    </section>
  );
}
