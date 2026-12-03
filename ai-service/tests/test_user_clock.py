import unittest
from datetime import datetime, timezone
from ai.user_clock import user_today


class UserClockTests(unittest.TestCase):
    def test_vietnam_after_midnight_while_server_is_previous_day(self):
        instant = datetime(2026, 12, 3, 18, 0, tzinfo=timezone.utc)
        self.assertEqual(user_today(now=instant).isoformat(), "2026-12-04")
        self.assertEqual(user_today("UTC", instant).isoformat(), "2026-12-03")

    def test_invalid_timezone_uses_app_default(self):
        instant = datetime(2026, 12, 31, 18, 0, tzinfo=timezone.utc)
        self.assertEqual(user_today("invalid-zone", instant).isoformat(), "2027-01-01")


if __name__ == "__main__":
    unittest.main()
