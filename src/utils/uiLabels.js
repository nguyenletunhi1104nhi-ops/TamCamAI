// Presentation only. Never use translated labels as database values or API arguments.
const labels = {
  Dashboard: "Tổng quan", Task: "Công việc", "Task List": "Danh sách công việc",
  Deadline: "Hạn hoàn thành", General: "Chung", Completed: "Đã hoàn thành",
  Pending: "Đang chờ", "In Progress": "Đang thực hiện", "To do": "Chưa bắt đầu",
  Calendar: "Lịch", Analytics: "Thống kê", Profile: "Hồ sơ", Settings: "Cài đặt",
  Study: "Học tập", Work: "Công việc", Meeting: "Cuộc họp", Personal: "Cá nhân",
  High: "Cao", Medium: "Trung bình", Low: "Thấp",
  scheduled: "Đã lên lịch",
  assignment: "Bài tập", contract: "Hợp đồng", meeting_notes: "Biên bản họp",
  announcement: "Thông báo", report: "Báo cáo", reference_material: "Tài liệu tham khảo",
  employee_dataset: "Dữ liệu nhân viên", kpi_dataset: "Dữ liệu KPI", sales_dataset: "Dữ liệu bán hàng",
  spreadsheet_dataset: "Bảng dữ liệu", unknown: "Chưa phân loại",
  "Luôn hỏi trước khi tạo task": "Luôn hỏi trước khi tạo công việc",
  "Chỉ hỏi khi có lịch/deadline": "Chỉ hỏi khi có lịch hoặc hạn hoàn thành",
};
export function uiLabel(value) { return Object.hasOwn(labels, value) ? labels[value] : value; }
