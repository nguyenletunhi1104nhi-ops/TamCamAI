import ast
from datetime import datetime, timezone
from pathlib import Path
import unittest
from ai.user_clock import user_today


class TaskDateQueryTests(unittest.TestCase):
    def setUp(self):
        source = ast.parse((Path(__file__).resolve().parents[1] / "app.py").read_text(encoding="utf-8-sig"))
        function = next(node for node in source.body if isinstance(node, ast.FunctionDef) and node.name == "find_tasks_by_date_query")
        instant = datetime(2026, 12, 3, 18, 0, tzinfo=timezone.utc)
        from datetime import timedelta
        namespace = {"datetime": datetime, "timedelta": timedelta,
                     "user_today": lambda name: user_today(name, instant)}
        exec(compile(ast.Module(body=[function], type_ignores=[]), "app-date-query", "exec"), namespace)
        self.query = namespace["find_tasks_by_date_query"]

    def test_today_matches_vietnam_task_at_1am(self):
        tasks = [{"id": "today", "title": "đi thi", "startDate": "2026-12-04"},
                 {"id": "yesterday", "deadline": "2026-12-03"}]
        self.assertEqual([task["id"] for task in self.query(tasks, "Hôm nay tôi cần làm những công việc gì?")], ["today"])
        self.assertEqual([task["id"] for task in self.query(tasks, "Hôm nay", "UTC")], ["yesterday"])

    def test_deadline_and_start_date_do_not_duplicate_task(self):
        task = {"id": "same", "startDate": "2026-12-04", "deadline": "2026-12-04"}
        self.assertEqual(self.query([task], "hôm nay"), [task])

    def test_tomorrow_uses_the_same_user_clock(self):
        task = {"id": "tomorrow", "deadline": "2026-12-05"}
        self.assertEqual(self.query([task], "ngày mai"), [task])
