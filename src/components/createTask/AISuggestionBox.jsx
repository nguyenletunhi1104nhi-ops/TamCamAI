import { CircleCheck, ListChecks, Clock3, Flag, Sparkles } from "lucide-react";
function AISuggestionBox() {
  const features = [
    [CircleCheck, "Phân tích nội dung", "AI hiểu nội dung và mục tiêu"],
    [ListChecks, "Đề xuất checklist", "Tạo danh sách công việc chi tiết"],
    [Clock3, "Gợi ý thời gian", "Ước lượng thời gian phù hợp"],
    [Flag, "Đề xuất ưu tiên", "Đánh giá mức độ ưu tiên"],
  ];

  return (
    <div className="ui-panel">
      <h3 className="font-bold text-lg mb-5">Nhờ AI hỗ trợ</h3>

      <div className="bg-gray-50 rounded-2xl p-5 mb-5">
        <p className="text-gray-700 leading-relaxed">
          Mô tả công việc ngắn gọn, AI sẽ giúp bạn phân tích và tạo danh sách bước chi tiết.
        </p>

        <button className="ui-button ui-button--primary w-full mt-4">
          <Sparkles size={18} aria-hidden="true" /> Tạo bằng AI
        </button>
      </div>

      <div className="space-y-4 text-sm">
        {features.map(([Icon, title, desc]) => (
          <div key={title} className="flex gap-3">
            <span className="w-9 h-9 rounded-xl bg-pink-50 flex items-center justify-center">
              <Icon size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-gray-500 mt-1">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AISuggestionBox;
