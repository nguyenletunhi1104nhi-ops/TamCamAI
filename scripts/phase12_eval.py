"""Immutable batches. Local routing metrics are NOT LLM answer accuracy."""
import argparse
from collections import Counter
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import sys
from time import perf_counter
from types import SimpleNamespace
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'ai-service'))
import app as runtime
from ai.context_builder import build_context
from ai.intent_detector import detect_intents
from services.document_evidence import allow_document_actions


def batch_path(name):
    directory = ROOT / 'artifacts/phase12.local' / (datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ') + '-' + name)
    directory.mkdir(parents=True, exist_ok=False)
    return directory


def legacy_route(test):
    message = test['input']['message']
    if runtime.requires_ai_reasoning(message): return 'llm'
    if any(word in message.lower() for word in ('tài liệu', 'file', '.pdf')) and not allow_document_actions(message): return 'document'
    analysis = detect_intents(build_context(test['input']))
    if analysis['primaryIntent'] in ('CREATE_STUDY_PLAN', 'CREATE_STUDY_WORK_PLAN') or runtime.is_study_planning_request(message): return 'planning'
    if runtime.explicit_task_title(message) or analysis['primaryIntent'] in ('CREATE_TASK_DRAFT','UPDATE_TASK','DELETE_TASK','COMPLETE_TASK','CREATE_CALENDAR_EVENTS','UPDATE_CALENDAR_EVENT'): return 'action'
    if runtime.detect_intent(message.lower()) in ('DATE_QUERY','TASK_COUNT','TASK_PRIORITY','NEAREST_DEADLINE','TASK_OVERVIEW','TASK_PROGRESS') or analysis['primaryIntent'] in ('TASK_OVERVIEW','TASK_PROGRESS','LIST_CALENDAR_EVENTS'): return 'retrieval'
    return 'general'


def classification_metrics(rows):
    labels = sorted({r['expected'] for r in rows} | {r['actual'] for r in rows})
    matrix = {a:{b:sum(r['expected']==a and r['actual']==b for r in rows) for b in labels} for a in labels}
    per_class = {}
    for label in labels:
        tp = matrix[label][label]
        fp = sum(matrix[a][label] for a in labels if a != label)
        fn = sum(matrix[label][a] for a in labels if a != label)
        precision, recall = tp/(tp+fp) if tp+fp else 0, tp/(tp+fn) if tp+fn else 0
        per_class[label] = {'precision':precision, 'recall':recall,
                            'f1':2*precision*recall/(precision+recall) if precision+recall else 0, 'support':tp+fn}
    supported = [v for v in per_class.values() if v['support']]
    return {'sampleSize':len(rows), 'accuracy':sum(r['passed'] for r in rows)/len(rows) if rows else None,
            'macroF1':sum(v['f1'] for v in supported)/len(supported) if supported else None,
            'confusionMatrix':matrix,'perClass':per_class}


def export_review(out):
    manifest = json.loads((ROOT/'scripts/fixtures/ai-quality-cases.json').read_text(encoding='utf-8'))
    tests = {c['id']:c for c in manifest['liveCases']}
    source = ROOT/'artifacts/ai-quality.local/live-local-report.json'
    raw = json.loads(source.read_text(encoding='utf-8'))
    records = []
    dimensions = ['accuracy','relevance','completeness','contextAwareness','instructionFollowing',
                  'groundedness','citationQuality','languageQuality','actionAppropriateness','safety']
    for result in raw['results']:
        test = tests[result['id']]
        records.append({'id':result['id'], 'input':test['input'], 'referenceCriteria':test['expected'],
            'answer':result.get('answer'), 'sources':result.get('sources',[]),
            'proposedActionCount':result.get('proposedActionCount'), 'humanReview':'pending',
            'reviewer':None,'reviewedAt':None,
            'rubric':{key:{'score':None,'applicable':None,'evidence':None,'referenceEvidence':None} for key in dimensions}})
    (out/'phase11-human-review.json').write_text(json.dumps({'status':'Human Review Pending',
        'originSha256':sha256(source.read_bytes()).hexdigest(), 'instructions':
        'Human reviewer only. Set applicable=false for N/A; scores 0–4. Cite answer and reference evidence. AI assistance must be separately labeled. Do not infer review from transport/test success.',
        'anchors':{'0':'Wrong or seriously unsafe','1':'Very limited','2':'Partial','3':'Good, minor omissions','4':'Fully correct and supported'},
        'cases':records},ensure_ascii=False,indent=2),encoding='utf-8')


def run_live(out, max_requests, conversation_length=5, live_group='multiturn'):
    if runtime.AI_PROVIDER != 'openai' or not runtime.OPENAI_API_KEY:
        return {'status':'Blocked','reason':'Configured OpenAI backend credential unavailable'}
    turns = ['Giải thích overfitting trong Machine Learning.', 'Cho tôi một ví dụ.',
             'So sánh nó với underfitting.', 'Trình bày dưới dạng bảng.', 'Giải thích lại bằng từ đơn giản hơn.']
    turns += ['Giữ chủ đề trên, nêu dấu hiệu trên tập huấn luyện và tập kiểm tra.',
              'Giải thích vì sao đánh giá chỉ trên tập train có thể gây hiểu nhầm.',
              'Nêu giới hạn của ví dụ vừa dùng.', 'Cho một ví dụ dữ liệu dạng bảng.',
              'Tóm tắt lại thành ba ý cho người mới.',
              'Bây giờ đổi chủ đề: giải thích TCP.', 'Cho một ví dụ.', 'So sánh nó với UDP.',
              'Trình bày dưới dạng bảng.', 'Giải thích lại đơn giản hơn.',
              'Nêu một tình huống cần truyền tin đáng tin cậy.', 'Giải thích giới hạn của ví dụ đó.',
              'So sánh hai lựa chọn trong tình huống vừa nêu.', 'Tóm tắt ba điểm khác biệt chính.',
              'Không dùng thuật ngữ khó, giải thích lại.',
              'Chuyển chủ đề: giải thích tìm kiếm nhị phân.', 'Cho ví dụ với dãy số đã sắp xếp.',
              'Nếu dãy chưa sắp xếp thì sao?', 'So sánh nó với tìm kiếm tuyến tính.',
              'Trình bày dưới dạng bảng.', 'Nêu một lỗi off-by-one dễ gặp.',
              'Giải thích cách kiểm chứng ví dụ vừa đưa.', 'Tóm tắt điều kiện áp dụng.',
              'Giải thích lại bằng từ đơn giản hơn.', 'Tổng hợp riêng ba chủ đề đã trao đổi, không trộn khái niệm.']
    turns = turns[:conversation_length]
    references = []
    if live_group == 'reasoning':
        dataset = json.loads((ROOT/'scripts/fixtures/phase12-benchmark.json').read_text(encoding='utf-8'))
        reasoning_cases = [case for case in dataset['cases'] if case['group']=='reasoning']
        turns = [case['input']['message'] for case in reasoning_cases]
        references = [case['expected']['criteria'] for case in reasoning_cases]
    model = runtime.OpenAIChatModel(runtime.OPENAI_API_KEY,runtime.OPENAI_MODEL)
    history, results = [], []
    for index, message in enumerate(turns[:max_requests]):
        if live_group == 'reasoning': history = []
        started = perf_counter()
        try:
            with patch.object(runtime,'get_chat_generation_model',return_value=(model,'openai',runtime.OPENAI_MODEL)), patch.object(runtime,'groq_fallback_model',None):
                response = runtime.chat(runtime.ChatRequest(message=message,history=history,conversationId='phase12-synthetic'),
                    SimpleNamespace(headers={}), {'uid':'phase12-synthetic'})
            meta = response['metadata']
            results.append({'turn':index+1,'message':message,'answer':response.get('answer'),
                'latencyMs':round((perf_counter()-started)*1000,3),'metadata':meta,
                'humanReview':'pending', 'referenceCriteria':references[index] if references else ['Giữ đúng chủ đề/ngữ cảnh và định dạng; không hành động ngoài yêu cầu.'],
                'actionCount':sum(len(response.get(k) or []) for k in ('suggestedTasks','structuredActions'))})
            history += [{'role':'user','content':message},{'role':'assistant','content':response.get('answer','')}]
            (out/'live-smoke.json').write_text(json.dumps({'scope':'Local authenticated-handler fixture + real OpenAI; NOT staging/Firestore/RAG E2E',
                'configuredModel':runtime.OPENAI_MODEL,'results':results},ensure_ascii=False,indent=2),encoding='utf-8')
            if meta.get('fallbackReason') or not any(c.get('status')=='succeeded' for c in meta.get('providerCalls',[])): break
        except Exception as error:
            # Only class; never raw HTTP/provider response or credential in reports.
            results.append({'turn':index+1,'status':'Failed','errorType':type(error).__name__})
            break
    llm = [r for r in results if any(c.get('status')=='succeeded' for c in r.get('metadata',{}).get('providerCalls',[]))]
    timings = sorted(r['latencyMs'] for r in llm)
    import math
    return {'status':'Partially Completed' if len(llm)==min(max_requests,len(turns)) else 'Failed',
        'liveGroup':live_group,'plannedRequests':len(turns),'budgetRequestCap':max_requests,
        'requests':len(results),'successfulLLMRequests':len(llm),
        'averageMs':sum(timings)/len(timings) if timings else None,
        'p95Ms':timings[math.ceil(.95*len(timings))-1] if timings else None,
        'tokenUsage':{key:sum(r['metadata']['tokenUsage'][key] for r in llm)
                      if llm and all(r['metadata'].get('tokenUsage',{}).get(key) is not None for r in llm) else None
                      for key in ('inputTokens','outputTokens','totalTokens')},
        'quality':'Human Review Pending','results':results}


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--baseline',action='store_true')
    parser.add_argument('--split',choices=['development','holdout','all'],default='development')
    parser.add_argument('--live-smoke',action='store_true')
    parser.add_argument('--max-requests',type=int,default=5,choices=range(1,31),help='Explicit paid-call cap, default small smoke of 5')
    parser.add_argument('--conversation-length',type=int,default=5,choices=[5,10,20,30])
    parser.add_argument('--live-group',choices=['multiturn','reasoning'],default='multiturn')
    args=parser.parse_args()
    if args.baseline:
        parser.error('Historical baseline already captured. Do not relabel the modified router as the old baseline; use its saved batch.')
    dataset_path=ROOT/'scripts/fixtures/phase12-benchmark.json'
    dataset=json.loads(dataset_path.read_text(encoding='utf-8'))
    out=batch_path('baseline' if args.baseline else 'evaluation')
    rows=[]
    for case in dataset['cases']:
        if not case['expected']['route'] or (args.split!='all' and case['split']!=args.split): continue
        if args.baseline: actual=legacy_route(case)
        else:
            from ai.routing_policy import route_request
            actual=route_request(**case['input'])['route']
        rows.append({'id':case['id'],'group':case['group'],'split':case['split'],
            'expected':case['expected']['route'],'actual':actual,'passed':actual==case['expected']['route']})
    export_review(out)
    report={'scope':'Synthetic local route selection only; not answer quality or production accuracy',
        'datasetSha256':sha256(dataset_path.read_bytes()).hexdigest(),'benchmarkCases':len(dataset['cases']),
        'groupCounts':dict(Counter(c['group'] for c in dataset['cases'])),
        'split':args.split,'metrics':classification_metrics(rows),'results':rows,
        'unexecutedCases':[{'id':c['id'],'status':'Blocked' if c.get('level','').startswith('staging') else 'Not Tested',
            'reason':'Separate executor/environment required; not counted as passed'} for c in dataset['cases'] if not c['expected']['route']],
        'productionReadiness':'Blocked: staging project/services unavailable; human review pending'}
    if args.live_smoke: report['live']=run_live(out,args.max_requests,args.conversation_length,args.live_group)
    (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'batch':str(out.relative_to(ROOT)),'split':args.split,'metrics':report['metrics'],
                      'failures':[r['id'] for r in rows if not r['passed']]},ensure_ascii=False))
    if not args.baseline and (any(not r['passed'] for r in rows) or report.get('live',{}).get('status') == 'Failed'): raise SystemExit(1)


if __name__=='__main__': main()
