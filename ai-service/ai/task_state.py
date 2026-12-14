"""Adapter for the same business status policy consumed by src/utils/taskState.js."""
import json
import re
import unicodedata
from pathlib import Path
from datetime import date

POLICY = json.loads((Path(__file__).resolve().parents[1] / "shared" / "task-status.json").read_text(encoding="utf-8"))


def normalized(value):
    text = unicodedata.normalize("NFD", str(value or "").lower()).replace("đ", "d")
    return re.sub(r"\s+", " ", "".join(c for c in text if not unicodedata.combining(c)).replace("_", " ").replace("-", " ")).strip()


def task_status(task):
    status = normalized(task.get("status"))
    if status in POLICY["cancelled"]:
        return "cancelled"
    if task.get("completed") is True or status in POLICY["completed"]:
        return "completed"
    if status in POLICY["in_progress"]:
        return "in_progress"
    return "todo"


def is_task_active(task):
    return task_status(task) not in ("completed", "cancelled")


def is_task_completed(task):
    return task_status(task) == "completed"


def rank_active_tasks(tasks, today):
    def key(task):
        deadline = str(task.get("deadline") or "")
        try:
            date.fromisoformat(deadline)
        except ValueError:
            deadline = ""
        overdue = bool(deadline and deadline < str(today))
        priority = POLICY["priority"].get(normalized(task.get("priority") or task.get("necessity")), 1)
        return (not overdue, deadline if overdue else "", -priority, deadline or "9999-12-31", str(task.get("id") or task.get("title")))
    return sorted((task for task in tasks if is_task_active(task)), key=key)
