import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import CreateTaskForm from "../../components/createTask/CreateTaskForm";
import AISuggestionBox from "../../components/createTask/AISuggestionBox";
import TaskTemplateBox from "../../components/createTask/TaskTemplateBox";
export default function CreateTask() {
  return (
    <div className="ui-stack">
      <Link to="/tasks" className="inline-flex items-center gap-2 self-start text-sm font-medium text-gray-500 hover:text-pink-600"><ArrowLeft size={18} />Quay lại công việc</Link>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">
        <CreateTaskForm />
        <div className="ui-stack"><AISuggestionBox /><TaskTemplateBox /></div>
      </div>
    </div>
  );
}
