import SectionHeader from "../ui/SectionHeader";
import { Bell, Repeat } from "lucide-react";

function ReminderCard({ task }) {
  return (
    <section className="border-t border-gray-200 pt-6">
      <SectionHeader title="Nhắc việc" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50">
          <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-pink-500 shadow-sm">
            <Bell size={22} />
          </div>

          <div>
            <p className="text-sm text-gray-500">Thông báo</p>

            <h4 className="font-semibold text-gray-800">
              {task?.reminder || "Không nhắc"}
            </h4>
          </div>
        </div>

        <div className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50">
          <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-pink-500 shadow-sm">
            <Repeat size={22} />
          </div>

          <div>
            <p className="text-sm text-gray-500">Lặp lại</p>

            <h4 className="font-semibold text-gray-800">
              {task?.repeat || "Không lặp lại"}
            </h4>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ReminderCard;