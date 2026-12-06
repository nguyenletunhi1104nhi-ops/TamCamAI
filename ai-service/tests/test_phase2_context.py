import json
import unittest
from datetime import datetime
from types import SimpleNamespace
from zoneinfo import ZoneInfo
from unittest.mock import patch

from ai.request_context import bound_chat_request, LIMIT_BYTES
from ai.calendar_context import calendar_busy_blocks
from ai.context_builder import build_context
from ai.study_work_planner import build_study_work_plan
from ai.time_parser import next_week_start


class Phase2ContextTests(unittest.TestCase):
    def test_bounded_context_and_allowlists(self):
        request = SimpleNamespace(message="phân tích công việc", tasks=[{"id": str(i), "title": "A", "userId": "u", "description": "d" * 10000, "status": "Hoàn thành", "private": "SECRET"} for i in range(200)],
            documents=[{"fileName": "a.pdf", "text": "RAW_SECRET" * 10000}], history=[{"role": "user", "content": "h" * 10000}] * 100,
            relevantContext=[{"fileName": "a.pdf", "text": "e" * 10000}] * 20, persistentMemory=[{"source": "system_inferred", "summary": "UNAPPROVED"}],
            contextBundle={"timezone": "invalid-zone", "calendarContext": {"events": []}}, userProfile={"email": "PRIVATE_EMAIL"},
            conversationSummary={"private": "SECRET"}, feedbackMemory="SECRET", qLearningPolicy="x" * 10000, retrievalStatus={})
        bound_chat_request(request, "u")
        self.assertLessEqual(len(json.dumps({key: getattr(request, key) for key in ("tasks", "documents", "history", "relevantContext", "persistentMemory", "contextBundle")}, ensure_ascii=False).encode()), LIMIT_BYTES)
        self.assertLessEqual(len(request.tasks), 12)
        self.assertEqual(request.tasks[0]["status"], "completed")
        self.assertEqual(request.contextBundle["timezone"], "Asia/Ho_Chi_Minh")
        self.assertEqual(request.persistentMemory, [])
        self.assertNotIn("SECRET", json.dumps(vars(request)))
        self.assertNotIn("PRIVATE_EMAIL", json.dumps(vars(request)))

    def test_real_calendar_constraints_and_legacy_cancellation(self):
        payload = {"message": "lập kế hoạch học Python", "tasks": [{"title": "Canceled", "status": "Đã hủy"}, {"title": "Done", "status": "Hoàn thành"}],
                   "contextBundle": {"timezone": "UTC", "calendarContext": {"events": [
                       {"title": "Existing", "allDay": True, "startDate": "2026-12-07", "endDate": "2026-12-08"},
                       {"title": "Canceled", "status": "Đã hủy", "allDay": True, "startDate": "2026-12-07"},
                   ]}}}
        context = build_context(payload)
        self.assertEqual(context["relevantTasks"], [])
        blocks = calendar_busy_blocks(context)
        self.assertEqual(len(blocks), 1)
        self.assertEqual(blocks[0]["end"], "2026-12-09T00:00:00+00:00")
        with patch("ai.study_work_planner.next_week_start", return_value=datetime(2026, 12, 7, tzinfo=ZoneInfo("UTC"))):
            plan = build_study_work_plan(context)
        self.assertEqual(plan["timezone"], "UTC")
        self.assertTrue(plan["validation"]["conflicts"])
        self.assertIn("Existing", [block["label"] for block in plan["constraints"]["hardBusyBlocks"]])

    def test_next_week_on_monday_is_next_monday(self):
        result = next_week_start(datetime(2026, 12, 7, 8, tzinfo=ZoneInfo("UTC")))
        self.assertEqual(result.isoformat(), "2026-12-14T00:00:00+00:00")


if __name__ == "__main__":
    unittest.main()
