import { GraduationCap, Briefcase, BookOpen, Users, ListChecks } from "lucide-react";
function TaskTemplateBox() {
  const templates = [
    [GraduationCap, "Bài tập"],
    [Briefcase, "Dự án cá nhân"],
    [BookOpen, "Ôn tập / Thi cử"],
    [Users, "Cuộc họp"],
    [ListChecks, "Công việc hằng ngày"],
  ];

  return (
    <div className="ui-panel">
      <h3 className="font-bold text-lg mb-5">Mẫu nhiệm vụ phổ biến</h3>

      <div className="space-y-3">
        {templates.map(([Icon, item]) => (
          <button
            key={item}
            className="w-full flex justify-between items-center border border-gray-200 rounded-2xl px-4 py-3 hover:bg-pink-50"
          >
            <span className="flex items-center gap-3">
              <Icon size={18} aria-hidden="true" />
              {item}
            </span>
            <span className="text-pink-500 font-bold text-xl">+</span>
          </button>
        ))}
      </div>

      <button className="w-full text-pink-500 font-semibold mt-5">
        Xem thêm mẫu
      </button>
    </div>
  );
}

export default TaskTemplateBox;
