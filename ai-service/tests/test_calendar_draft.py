import unittest

from ai.calendar_draft import parse_explicit_calendar_slot


class CalendarDraftTests(unittest.TestCase):
    def test_preserves_date_and_time_even_for_study_keywords(self):
        result = parse_explicit_calendar_slot("Tạo lịch ôn tập báo cáo ngày 2027-01-02 từ 09:00 đến 10:00. Hãy đề xuất bản nháp để tôi duyệt.")
        self.assertEqual(result["draft"]["startDate"], "2027-01-02")
        self.assertEqual(result["draft"]["startTime"], "09:00")
        self.assertEqual(result["draft"]["endTime"], "10:00")
        self.assertEqual(result["draft"]["title"], "ôn tập báo cáo")

    def test_day_month_year_and_h_notation(self):
        result = parse_explicit_calendar_slot("Thêm lịch họp ngày 02/01/2027 từ 09h15 đến 10h45")
        self.assertEqual(result["draft"]["startDate"], "2027-01-02")
        self.assertEqual(result["draft"]["startTime"], "09:15")
        self.assertEqual(result["draft"]["endTime"], "10:45")

    def test_invalid_dates_and_ranges_ask_for_clarification(self):
        for date, start, end in [("2027-02-30", "09:00", "10:00"), ("2027-01-02", "25:00", "26:00"),
                                 ("2027-01-02", "09:00", "08:00"), ("2027-01-02", "09:00", "09:00")]:
            with self.subTest(date=date, start=start, end=end):
                self.assertIn("error", parse_explicit_calendar_slot(f"Tạo lịch họp ngày {date} từ {start} đến {end}"))

    def test_general_plans_and_recurring_events_keep_existing_route(self):
        for message in ["Lập kế hoạch học IELTS trong 3 tháng", "Tạo lịch học mỗi ngày từ 09:00 đến 10:00 ngày 2027-01-02",
                        "Đổi lịch họp ngày 2027-01-02 từ 09:00 đến 10:00"]:
            self.assertIsNone(parse_explicit_calendar_slot(message))


if __name__ == "__main__":
    unittest.main()
