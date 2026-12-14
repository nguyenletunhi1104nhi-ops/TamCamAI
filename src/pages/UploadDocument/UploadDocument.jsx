import { useState } from "react";

import UploadHeader from "../../components/upload/UploadHeader";
import DropZone from "../../components/upload/DropZone";
import SelectedFileCard from "../../components/upload/SelectedFileCard";
import UploadButton from "../../components/upload/UploadButton";
import TamCamMascot from "../../components/brand/TamCamMascot";
import { FileText, Target, CheckSquare, Sparkles, Lightbulb, CircleCheck } from "lucide-react";

const fileTypes = ["PDF", "DOCX", "PPTX", "TXT", "XLSX", "CSV", "JSON"];

function UploadDocument() {
  const [selectedFile, setSelectedFile] = useState(null);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">
      <div className="ui-stack">
        <UploadHeader />

        <DropZone onFileSelect={setSelectedFile} />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {fileTypes.map((type) => (
            <div
              key={type}
              className="bg-white border border-gray-200 rounded-2xl p-4 flex items-center justify-center gap-2 font-semibold"
            >
              <FileText size={18} className="text-pink-500" />
              {type}
            </div>
          ))}
        </div>

        <SelectedFileCard
          file={selectedFile}
          onRemove={() => setSelectedFile(null)}
        />

        <UploadButton file={selectedFile} />
      </div>

      <aside className="space-y-6">
        <div className="ui-panel">
          <h2 className="text-lg font-semibold mb-5">TamCam AI sẽ phân tích</h2>

          <div className="space-y-5">
            {[
              [FileText, "Trích xuất nội dung", "AI đọc và hiểu nội dung tài liệu của bạn"],
              [Target, "Nhận diện nhiệm vụ", "Tự động tìm công việc, hạn hoàn thành, sự kiện"],
              [CheckSquare, "Tạo nhiệm vụ", "Chuyển đổi thành công việc cụ thể trong lịch"],
              [Sparkles, "Gợi ý thông minh", "Đưa ra ưu tiên và bước cần làm"],
            ].map(([Icon, title, desc]) => (
              <div key={title} className="flex gap-4">
                <div className="w-11 h-11 rounded-2xl bg-pink-50 flex items-center justify-center text-xl">
                  <Icon size={20} strokeWidth={1.8} className="text-pink-500" />
                </div>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-gray-500 mt-1">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-pink-600"><Lightbulb size={20} />Mẹo hay</h2>
          <p className="text-gray-700 mt-4 leading-7">
            Tài liệu càng rõ ràng, AI càng hiểu chính xác. Hãy ưu tiên tệp có
            tiêu đề, bullet points, ngày tháng và hạn hoàn thành cụ thể.
          </p>
          <TamCamMascot size="card" className="mt-4 ml-auto" />
        </div>

        <div className="ui-panel">
          <h2 className="text-lg font-semibold mb-4">Tiếp tục với tài liệu</h2>
          <div className="space-y-3 text-sm text-gray-600">
            <p className="flex items-start gap-2"><CircleCheck size={16} className="mt-0.5 shrink-0 text-green-700" aria-hidden="true" />Tài liệu mới nhất sẽ được lưu để hỏi đáp trong Trò chuyện AI.</p>
            <p className="flex items-start gap-2"><CircleCheck size={16} className="mt-0.5 shrink-0 text-green-700" aria-hidden="true" />Bạn có thể hỏi: “Tài liệu vừa tải lên nói gì?”</p>
            <p className="flex items-start gap-2"><CircleCheck size={16} className="mt-0.5 shrink-0 text-green-700" aria-hidden="true" />Hoặc: “Tài liệu có hạn hoàn thành nào không?”</p>
          </div>
        </div>
      </aside>
    </div>
  );
}

export default UploadDocument;
