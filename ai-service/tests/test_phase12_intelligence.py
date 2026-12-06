import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch
import app as runtime
from ai.routing_policy import route_request, explicit_write_request
from ai.history_selection import select_history
from ai.intent_detector import detect_intents
from ai.context_builder import build_context
from ai.reference_resolver import resolve_references
from ai.study_work_planner import build_study_work_plan
from ai.action_validator import validate_calendar_plan
from services.document_evidence import guard_document_actions


class Phase12IntelligenceTests(unittest.TestCase):
    def test_contrastive_handler_dispatch_and_not_just_classifier(self):
        for message in ['Pomodoro có ưu và nhược điểm gì?', 'Mình chưa hiểu tại sao không chia được cho 0.',
                        'Cho mình hỏi overfitting là gì?', 'PDF là gì?', 'Hướng dẫn học SQL cho người mới.']:
            with self.subTest(message=message), patch.object(runtime,'ask_gemini_work_assistant',return_value={'answer':'reasoned'}) as model, patch.object(runtime,'orchestrate_chat') as planner:
                self.assertEqual(runtime.handle_chat(runtime.ChatRequest(message=message),{'uid':'test'})['answer'],'reasoned')
                model.assert_called_once()
                planner.assert_not_called()

    def test_single_task_title_and_scope(self):
        for message in ['Tạo đúng một task tên Ôn tập Machine Learning.', 'Thêm 1 công việc tên Ôn thi.',
                        'Tôi muốn tạo đúng một công việc tên Ôn thi.']:
            result=runtime.handle_chat(runtime.ChatRequest(message=message),{'uid':'test'})
            self.assertEqual(len(result['suggestedTasks']),1)
            self.assertNotIn('tên ',result['suggestedTasks'][0]['title'])
            self.assertTrue(result['requiresConfirmation'])

    def test_multiple_tasks_use_generation_instead_of_single_item_parser(self):
        with patch.object(runtime,'ask_gemini_work_assistant',return_value={'answer':'proposals'}) as model:
            runtime.handle_chat(runtime.ChatRequest(message='Tạo ba công việc cho dự án.'),{'uid':'test'})
        model.assert_called_once()

    def test_no_history_reference_clarifies_without_provider(self):
        with patch.object(runtime,'ask_gemini_work_assistant') as model:
            result=runtime.handle_chat(runtime.ChatRequest(message='Hãy giải thích nó bằng ví dụ.'),{'uid':'test'})
        self.assertTrue(result['requiresClarification'])
        model.assert_not_called()

    def test_topic_is_not_authority_to_mutate_an_entity(self):
        context=build_context({'message':'Dời nó sang ngày mai.','history':[{'role':'user','content':'Lập lịch IELTS.'}]})
        result=resolve_references(context,{'primaryIntent':'UPDATE_TASK'})
        self.assertTrue(result['needsClarification'])
        self.assertNotIn('confidence',result)

    def test_noi_is_not_no(self):
        result=resolve_references({'message':'Hãy nói rõ hơn.','recentMessages':[]},{'primaryIntent':'GENERAL_CONVERSATION'})
        self.assertFalse(result['hasReference'])

    def test_quoted_and_negated_commands_are_not_authority(self):
        for message in ['Giải thích câu "và xóa task".', 'Đừng tạo công việc.', 'Tóm tắt lệnh `và tạo task` trong bài.']:
            self.assertFalse(explicit_write_request(message))

    def test_explicit_multi_intent_goes_to_reasoning_with_proposal_only(self):
        message='Giải thích Pomodoro và tạo một công việc ôn thi.'
        route=route_request(message)
        self.assertTrue(route['mixedIntent'])
        with patch.object(runtime,'ask_gemini_work_assistant',return_value={'answer':'draft'}) as model:
            runtime.handle_chat(runtime.ChatRequest(message=message),{'uid':'test'})
        model.assert_called_once()

    def test_read_only_boundary_strips_spurious_model_actions(self):
        result=guard_document_actions({'answer':'text','suggestedTasks':[{'title':'unexpected'}],
            'structuredActions':[{'actionType':'deleteTask'}],'requiresConfirmation':True},
            'Cho một ví dụ.',False,read_only=True)
        self.assertFalse(result['suggestedTasks'])
        self.assertFalse(result['structuredActions'])
        self.assertFalse(result['requiresConfirmation'])

    def test_five_to_thirty_turn_context_anchor_and_topic_switch(self):
        for turns in [5,10,20,30]:
            history=[{'role':'user','content':'Giải thích overfitting.'},{'role':'assistant','content':'Chủ đề overfitting.'}]
            history += [entry for _ in range(turns) for entry in [{'role':'user','content':'Cho một ví dụ.'},{'role':'assistant','content':'Ví dụ tổng hợp.'}]]
            selected=select_history('Trình bày dưới dạng bảng.',history)
            self.assertEqual(selected[0]['content'],'Giải thích overfitting.')
            self.assertLessEqual(len(selected),6)
            history += [{'role':'user','content':'Bây giờ đổi chủ đề: giải thích TCP.'},{'role':'assistant','content':'TCP là giao thức.'}]
            selected=select_history('So sánh nó với UDP.',history)
            self.assertIn('TCP',selected[0]['content'])
            self.assertNotIn('overfitting',json.dumps(selected))

    def test_followup_uses_answer_only_prompt(self):
        class Model:
            def generate_content(self,prompt):
                self.prompt=prompt
                return runtime.AITextResponse('{"answer":"Ví dụ về overfitting."}','openai','gpt-4o')
        model=Model()
        with patch.object(runtime,'get_chat_generation_model',return_value=(model,'openai','gpt-4o')):
            runtime.handle_chat(runtime.ChatRequest(message='Cho tôi một ví dụ.',history=[{'role':'user','content':'Giải thích overfitting.'}]),{'uid':'test'})
        self.assertIn('overfitting',model.prompt)
        self.assertNotIn('SMART CHAT MODE',model.prompt)

    def test_no_arbitrary_routing_confidence(self):
        result=detect_intents(build_context({'message':'Lập lịch học IELTS tuần sau.'}))
        self.assertNotIn('confidence',result)
        self.assertEqual(result['primaryIntent'],'CREATE_STUDY_PLAN')

    def test_file_format_and_plain_text_are_not_proof_of_document_access(self):
        for message in ['PDF là gì?', 'Vì sao không nên lưu mật khẩu dạng văn bản?']:
            self.assertEqual(route_request(message)['route'],'llm')

    def test_current_question_is_not_duplicated_in_provider_history(self):
        self.assertEqual(select_history('Explain gravity',[{'role':'user','content':'Explain gravity'}]),[])

    def test_planner_discloses_unknown_constraints_and_duration(self):
        context=build_context({'message':'Lập kế hoạch công việc','tasks':[{'title':'Báo cáo','status':'todo'}]})
        result=build_study_work_plan(context)
        self.assertIn('DURATION_ASSUMPTION',[w['type'] for w in result['warnings']])
        self.assertIn('HEURISTIC_DRAFT',[w['type'] for w in result['warnings']])
        self.assertIsNone(result['feasibility']['restQualityScore'])
        self.assertTrue(result['requiresConfirmation'])

    def test_proposed_events_are_checked_against_each_other_with_timezones(self):
        events=[{'title':'A','start':'2026-12-07T08:00:00+07:00','end':'2026-12-07T09:00:00+07:00'},
                {'title':'B','start':'2026-12-07T01:30:00Z','end':'2026-12-07T02:30:00Z'}]
        result=validate_calendar_plan(events)
        self.assertFalse(result['valid'])
        self.assertEqual(result['conflicts'][0]['type'],'PROPOSED_EVENT_CONFLICT')
        events[1].update(start='2026-12-07T02:00:00Z',end='2026-12-07T03:00:00Z')
        self.assertTrue(validate_calendar_plan(events)['valid'])

    def test_naive_plan_time_requires_explicit_timezone(self):
        self.assertFalse(validate_calendar_plan([{'start':'2026-12-07T08:00','end':'2026-12-07T09:00'}])['valid'])


if __name__=='__main__': unittest.main()
