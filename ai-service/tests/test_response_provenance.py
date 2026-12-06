import json
import unittest
from concurrent.futures import ThreadPoolExecutor
from time import perf_counter
from types import SimpleNamespace
from unittest.mock import patch

import app as runtime
from ai.response_metadata import CALLS, observe_generation, finalize_response, validated_sources, with_origin


class FakeModel:
    def __init__(self, provider="openai", model="gpt-4o-actual", payload=None, fail=False):
        self.provider, self.model, self.fail = provider, model, fail
        self.payload = payload or {"answer": "Gravity is a force.", "intent": "GENERAL_CONVERSATION"}

    def generate_content(self, prompt):
        def run():
            if self.fail:
                raise RuntimeError("provider unavailable")
            return runtime.AITextResponse(json.dumps(self.payload, ensure_ascii=False), self.provider, self.model)
        return observe_generation(self.provider, self.model, run)


class ResponseProvenanceTests(unittest.TestCase):
    def call(self, message="Explain gravity", **fields):
        # These are downstream provenance/provider tests with already-retrieved fixtures.
        # The real ownership/rehydration boundary is covered by test_document_evidence.py.
        with patch.object(runtime, "verify_document_evidence"):
            return runtime.chat(runtime.ChatRequest(message=message, conversationId="conversation-a", **fields),
                                SimpleNamespace(headers={"X-TamCam-Request-Id": "test-request"}), {"uid": "user-a"})

    def test_rule_does_not_advertise_configured_model(self):
        with patch.object(runtime, "get_chat_generation_model", side_effect=AssertionError("no LLM expected")):
            response = self.call("hi")
        meta = response["metadata"]
        self.assertEqual(meta["processingMode"], "local_rule")
        self.assertFalse(meta["llmCalled"])
        self.assertEqual(meta["model"], "")
        self.assertEqual(meta["requestId"], "test-request")
        self.assertEqual(meta["conversationId"], "conversation-a")
        self.assertGreaterEqual(meta["latencyMs"], 0)
        self.assertTrue(meta["messageId"])

    def test_real_openai_adapter_uses_response_model_with_mocked_http(self):
        class HttpResponse:
            def __enter__(self):
                return self
            def __exit__(self, *args):
                return False
            def read(self):
                return json.dumps({"model": "gpt-4o-provider-snapshot", "choices": [{"message": {"content": json.dumps({"answer": "Gravity is a force."})}}]}).encode()
        adapter = runtime.OpenAIChatModel("test-only-not-a-real-key", "gpt-4o")
        with patch.object(runtime, "get_chat_generation_model", return_value=(adapter, "openai", "configured-name")), \
             patch.object(runtime.urllib.request, "urlopen", return_value=HttpResponse()) as transport:
            response = self.call()
        self.assertEqual(transport.call_count, 1)
        request = transport.call_args.args[0]
        self.assertEqual(json.loads(request.data)["model"], "gpt-4o")
        self.assertEqual(response["metadata"]["model"], "gpt-4o-provider-snapshot")
        self.assertEqual(response["metadata"]["providerCalls"][0]["requestedModel"], "gpt-4o")

    def test_actual_model_and_hybrid_only_when_context_provided(self):
        model = FakeModel(payload={"answer": "Gravity is a force.", "metadata": {"provider": "forged", "model": "fake"}})
        with patch.object(runtime, "get_chat_generation_model", return_value=(model, "openai", "configured-only")):
            plain = self.call()
            hybrid = self.call(tasks=[{"title": "Work", "status": "todo"}])
        self.assertEqual(plain["metadata"]["processingMode"], "llm")
        self.assertEqual(plain["metadata"]["model"], "gpt-4o-actual")
        self.assertEqual(plain["metadata"]["provider"], "openai")
        self.assertTrue(plain["metadata"]["answerGeneratedByLlm"])
        self.assertEqual(hybrid["metadata"]["processingMode"], "hybrid")

    def test_openai_failure_records_groq_as_final_provider(self):
        with patch.object(runtime, "get_chat_generation_model", return_value=(FakeModel(fail=True), "openai", "gpt-4o")), \
             patch.object(runtime, "groq_fallback_model", FakeModel(provider="groq", model="groq-actual")):
            response = self.call()
        meta = response["metadata"]
        self.assertEqual((meta["provider"], meta["model"]), ("groq", "groq-actual"))
        self.assertEqual([call["status"] for call in meta["providerCalls"]], ["failed", "succeeded"])

    def test_failed_providers_return_basic_mode_without_final_model(self):
        with patch.object(runtime, "get_chat_generation_model", return_value=(FakeModel(fail=True), "openai", "gpt-4o")), \
             patch.object(runtime, "groq_fallback_model", None):
            response = self.call()
        meta = response["metadata"]
        self.assertEqual(meta["processingMode"], "fallback")
        self.assertEqual(meta["model"], "")
        self.assertTrue(meta["llmCalled"])
        self.assertFalse(meta["answerGeneratedByLlm"])
        self.assertTrue(meta["fallbackReason"])
        self.assertIn("hỗ trợ cơ bản", response["answer"])

    def test_repair_replaced_by_local_extract_clears_model(self):
        evidence = [{"citationId": "S1", "fileName": "real.pdf", "text": "Đoạn nội dung có thật."}]
        with patch.object(runtime, "get_chat_generation_model", return_value=(FakeModel(), "openai", "gpt-4o")), \
             patch.object(runtime, "answer_has_unsupported_critical_facts", return_value=["unsupported"]):
            response = self.call(relevantContext=evidence)
        self.assertEqual(response["metadata"]["processingMode"], "fallback")
        self.assertEqual(response["metadata"]["model"], "")
        self.assertFalse(response["metadata"]["answerGeneratedByLlm"])
        self.assertEqual(len(response["metadata"]["providerCalls"]), 2)
        self.assertIn("Đoạn nội dung có thật", response["answer"])

    def test_sources_must_resolve_to_retrieved_content(self):
        evidence = [{"citationId": "S1", "fileName": "real.pdf", "text": "Known evidence", "page": 2}]
        payload = {"answer": "Known text [S1]. Fabricated reference [S99].", "sources": [
            {"citationId": "S1", "fileName": "WRONG.pdf", "url": "https://fake.example"},
            {"citationId": "S99", "fileName": "fake.pdf"}]}
        with patch.object(runtime, "get_chat_generation_model", return_value=(FakeModel(payload=payload), "openai", "gpt-4o")), \
             patch.object(runtime, "answer_has_unsupported_critical_facts", return_value=[]):
            response = self.call(relevantContext=evidence)
        self.assertEqual(response["sources"], [{"citationId": "S1", "fileName": "real.pdf", "retrievalSource": "provided-document-excerpt", "page": 2, "excerpt": "Known evidence"}])
        self.assertNotIn("[S99]", response["answer"])
        self.assertNotIn("fake.example", json.dumps(response))
        self.assertEqual(validated_sources(["S1"], [{"citationId": "S1", "fileName": "real.pdf"}]), [])

    def test_document_without_content_never_claims_reading(self):
        with patch.object(runtime, "get_chat_generation_model", side_effect=AssertionError("must not call provider")):
            response = self.call("Tóm tắt file PDF", documents=[{"fileName": "empty.pdf"}])
        self.assertEqual(response["metadata"]["processingMode"], "local_rule")
        self.assertFalse(response["metadata"]["llmCalled"])
        self.assertEqual(response["sources"], [])
        self.assertIn("chưa truy xuất", response["answer"])

    def test_unverified_write_claim_replaced_and_origin_changed(self):
        with patch.object(runtime, "get_chat_generation_model", return_value=(FakeModel(payload={"answer": "Tôi đã tạo công việc cho bạn."}), "openai", "gpt-4o")):
            response = self.call()
        self.assertIn("chưa ghi", response["answer"])
        self.assertEqual(response["metadata"]["processingMode"], "fallback")
        self.assertEqual(response["metadata"]["model"], "")
        self.assertFalse(response["metadata"]["answerGeneratedByLlm"])

    def test_model_cannot_claim_document_read_without_evidence(self):
        with patch.object(runtime, "get_chat_generation_model", return_value=(FakeModel(payload={"answer": "Tôi đã đọc tài liệu của bạn."}), "openai", "gpt-4o")):
            response = self.call()
        self.assertEqual(response["metadata"]["processingMode"], "fallback")
        self.assertEqual(response["metadata"]["model"], "")
        self.assertIn("chưa truy xuất", response["answer"])

    def test_draft_not_persisted(self):
        response = self.call("Tạo lịch họp ngày 2027-01-02 từ 09:00 đến 10:00")
        self.assertEqual(response["metadata"]["responseType"], "action_proposal")
        self.assertTrue(response["requiresConfirmation"])
        self.assertFalse(response["metadata"]["llmCalled"])

    def test_trace_context_isolated_between_threads(self):
        def run(name):
            calls = []
            token = CALLS.set(calls)
            try:
                FakeModel(model=name).generate_content("prompt")
                return finalize_response(with_origin({"answer": "ok"}, "llm"), calls=calls,
                    conversation_id=name, request_id=name, started=perf_counter())
            finally:
                CALLS.reset(token)
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(run, ["model-a", "model-b"]))
        self.assertEqual([item["metadata"]["model"] for item in results], ["model-a", "model-b"])
        self.assertTrue(all(len(item["metadata"]["providerCalls"]) == 1 for item in results))


if __name__ == "__main__":
    unittest.main()
