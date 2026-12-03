import { Link } from "react-router-dom";
export default function AISuggestionCard() {
  return (
    <section className="bg-pink-50 rounded-3xl border border-pink-100 p-5 shadow-sm">
      <h3 className="font-bold mb-3">Lên kế hoạch cùng AI</h3>
      <p className="text-sm text-gray-700 leading-6">Trao đổi với TamCam AI để sắp xếp công việc và lập lịch học từ tài liệu của bạn.</p>
      <Link to="/chat" className="mt-4 inline-block bg-pink-500 text-white px-5 py-2 rounded-xl text-sm">Mở AI Chat</Link>
    </section>
  );
}
