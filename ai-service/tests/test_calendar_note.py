import unittest
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import patch
import app as runtime
from ai.calendar_note import parse_calendar_note
from ai.routing_policy import is_calendar_note, route_request
from services.document_evidence import guard_document_actions

NOW = datetime(2026, 12, 7, 0, 30, tzinfo=timezone.utc)
FIRST = 'Mai 9h sáng tôi có lịch thi bạn note lại cho tôi'
SECOND = 'chiều nay 5h tôi có lịch kiểm tra'


class CalendarNoteTests(unittest.TestCase):
    def test_screenshot_messages_ask_duration_without_inventing_a_task(self):
        for message, title, day, clock in [(FIRST, 'Thi', '2026-12-08', '09:00'), (SECOND, 'Kiểm tra', '2026-12-07', '17:00')]:
            with self.subTest(message=message):
                result = parse_calendar_note(message, now=NOW)
                self.assertNotIn('event', result)
                for value in (title, day, clock, 'giờ kết thúc hoặc thời lượng', 'chưa tạo lịch'):
                    self.assertIn(value, result['question'])
                self.assertNotIn('90 phút', result['question'])
                self.assertNotIn('30 phút', result['question'])
                self.assertEqual(route_request(message)['route'], 'action')

    def test_duration_reply_preserves_resolved_date_even_after_midnight(self):
        question = parse_calendar_note(FIRST, now=NOW)['question']
        history = [{'role': 'user', 'content': FIRST}, {'role': 'assistant', 'content': question}]
        event = parse_calendar_note('1 tiếng', history, now=datetime(2026,12,8,20,tzinfo=timezone.utc))['event']
        self.assertEqual((event['title'], event['startDate'], event['startTime'], event['endTime']), ('Thi','2026-12-08','09:00','10:00'))
        self.assertEqual(event['timezone'], 'Asia/Ho_Chi_Minh')
        self.assertNotIn('reminder', event)
        guarded = guard_document_actions({'calendarDrafts':[event]}, '1 tiếng', False, read_only=True, history=history)
        self.assertEqual(len(guarded['calendarDrafts']), 1)

    def test_afternoon_end_reply_and_explicit_duration(self):
        question = parse_calendar_note(SECOND, now=NOW)['question']
        history = [{'role':'user','content':SECOND},{'role':'assistant','content':question}]
        self.assertEqual(parse_calendar_note('đến 6h', history, now=NOW)['event']['endTime'],'18:00')
        event=parse_calendar_note(FIRST+' trong 45 phút', now=NOW)['event']
        self.assertEqual(event['endTime'],'09:45')
        self.assertEqual(event['title'],'Thi')

    def test_user_timezone_not_server_utc_date(self):
        now=datetime(2026,12,6,18,30,tzinfo=timezone.utc)
        self.assertIn('2026-12-08',parse_calendar_note(FIRST,now=now)['question'])
        self.assertIn('2026-12-07',parse_calendar_note(FIRST,timezone_name='UTC',now=now)['question'])

    def test_unaccented_vietnamese_keeps_clean_title(self):
        result=parse_calendar_note('Mai 9h sang toi co lich thi ban note lai cho toi trong 60 phut',now=NOW)
        self.assertEqual(result['event']['title'],'Thi')
        self.assertEqual(result['event']['endTime'],'10:00')

    def test_ambiguous_or_invalid_time_never_creates_event(self):
        for message in ['Mai 9h tôi có lịch thi','Mai 25h sáng tôi có lịch thi',
                        'Mai 9h70 sáng tôi có lịch thi','Mai 12h sáng tôi có lịch thi',
                        FIRST+' trong 0 phút', FIRST+' trong 999 giờ']:
            with self.subTest(message=message):
                self.assertIn('question',parse_calendar_note(message,now=NOW))
        question=parse_calendar_note(FIRST,now=NOW)['question']
        history=[{'role':'user','content':FIRST},{'role':'assistant','content':question}]
        self.assertIn('question',parse_calendar_note('đến 8h',history,now=NOW))

    def test_questions_quotes_negations_documents_and_hypotheticals_are_not_commands(self):
        for message in ['Ngày mai tôi có lịch gì?',FIRST+'?', 'Đừng ghi '+FIRST,
                        'Nếu '+FIRST, 'Giải thích câu "'+FIRST+'"',
                        'Theo tài liệu '+FIRST,FIRST+', đừng ghi lại',
                        'Mai 9h sáng tôi chưa có lịch thi', 'Hôm qua 9h sáng tôi có lịch thi']:
            with self.subTest(message=message):
                self.assertFalse(is_calendar_note(message))
                self.assertIsNone(parse_calendar_note(message,now=NOW))
        self.assertIsNone(parse_calendar_note('1 tiếng',[]))

    def test_actual_handler_and_guard_emit_only_one_pending_calendar_proposal(self):
        first=runtime.ChatRequest(message=FIRST)
        with patch('ai.calendar_note.user_today',return_value=NOW.date()), patch.object(runtime,'ask_gemini_work_assistant') as llm, patch.object(runtime,'orchestrate_chat') as planner:
            clarification=runtime.chat(first,SimpleNamespace(headers={}),{'uid':'test'})
            self.assertTrue(clarification['requiresClarification'])
            second=runtime.ChatRequest(message='1 tiếng',history=[{'role':'user','content':FIRST},{'role':'assistant','content':clarification['answer']}])
            result=runtime.chat(second,SimpleNamespace(headers={}),{'uid':'test'})
            self.assertEqual(result['suggestedTasks'],[])
            self.assertEqual(len(result['calendarDrafts']),1)
            self.assertTrue(result['requiresConfirmation'])
            self.assertEqual(result['status'],'pending_confirmation')
            self.assertEqual(result['metadata']['processingMode'],'local_rule')
            self.assertFalse(result['metadata']['llmCalled'])
            llm.assert_not_called();planner.assert_not_called()
