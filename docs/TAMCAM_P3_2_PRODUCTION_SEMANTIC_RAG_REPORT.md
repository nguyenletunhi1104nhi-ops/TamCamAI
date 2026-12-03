# TAMCAM P3.2 Production Semantic RAG Report

## 1. P3.1 Baseline

P3.1 had document classification, routing, chunking, grounding policy, citation objects, user isolation, an `EmbeddingProvider` abstraction, a `VectorStore` abstraction, degraded lexical retrieval, and a semantic evaluation harness.

The baseline was still PARTIAL because default runtime used `local-hash` vectors and Firestore search loaded matching records then ranked them in Node.js.

## 2. Provider Options Evaluated

| Provider / Model | Semantic quality | Vietnamese support | Cross-language support | Cost | Latency | API compatibility | Deployment complexity | Rate limit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OpenAI-compatible multilingual embedding API | High if using a multilingual model | Depends on selected model, generally strong | Strong for modern multilingual embeddings | Paid / low per embedding | Network-bound | Matches existing P3.1 hook | Low | Provider-specific |
| Gemini embedding API | Strong | Strong | Strong | Requires Gemini billing/key | Network-bound | Needs separate adapter | Medium | Google limits |
| Local multilingual transformer | Good if model is large enough | Good | Good | No API cost | High CPU/RAM | New runtime path | High on Render free | Local resource-bound |
| Hash n-gram / lexical | Low | Weak | Weak | Free | Fast | Already present | Low | None |

## 3. Provider Selected

P3.2 keeps `openai-compatible` as the production semantic provider hook.

## 4. Why Selected

It fits the current Node server abstraction, keeps the key server-side, supports hosted multilingual embedding providers, and avoids deploying a heavy local model on Render free-tier resources.

## 5. Embedding Model

Configured by environment:

```text
RAG_EMBEDDING_PROVIDER=openai-compatible
RAG_EMBEDDING_BASE_URL=https://api.openai.com/v1
RAG_EMBEDDING_MODEL=<multilingual embedding model>
RAG_EMBEDDING_API_KEY=<server-side key>
```

No browser `VITE_` embedding key is used.

## 6. Embedding Dimensions / Version

Semantic version:

```text
p3.2-real-semantic-v1:<model>
```

Dimensions are validated from provider config/response and persisted as `embeddingDimensions`. Hash fallback remains explicitly marked:

```text
legacy-hash-ngram-v1
```

## 7. Vector Store Selected

Primary production path:

```text
RAG_VECTOR_STORE=firestore-native
```

Fallback/dev path:

```text
RAG_VECTOR_STORE=firestore-scan
```

Test path:

```text
MemoryVectorStore
```

## 8. Vector Index Architecture

P3.2 adds Firestore native vector query support using:

```text
FieldValue.vector(...)
Query.findNearest(...)
distanceMeasure=COSINE
```

`firestore-scan` is still available as degraded/dev fallback, but is not counted as a production vector index.

## 9. User Isolation

Vector query applies:

```text
where("userId", "==", uid)
```

before nearest-neighbor search.

## 10. Document Filtering

When `documentIds` are provided, vector query applies:

```text
where("documentId", "in", documentIds)
```

before nearest-neighbor search.

## 11. Semantic Retrieval

`retrieveRelevantChunks()` now keeps semantic retrieval primary when the provider is semantic. If semantic search runs but evidence is weak, it abstains instead of silently falling back to lexical.

## 12. Hybrid / Reranking

Semantic score is primary. Lexical overlap remains a secondary reranking signal. It does not override no-answer safety.

## 13. Evidence Threshold

Current thresholds:

```text
semantic min score: 0.24
degraded min score: 0.04
degraded lexical evidence min: 0.14
```

These are evaluation-controlled and should be recalibrated when a real provider is configured.

## 14. Grounding Policy

If evidence is insufficient, answer generation returns a refusal-style response and no citations.

## 15. Citation Validation

Citations are built from retrieved chunk metadata. The backend maps `S1`, `S2`, etc. to actual document/chunk metadata.

## 16. Reindex Strategy

`POST /api/documents/reindex` reuses existing chunks or rechunks legacy text, embeds in batch, upserts vectors, and updates `semanticIndex`.

It skips reindexing when:

```text
sourceHash unchanged
embeddingVersion unchanged
indexVersion unchanged
indexedCount == chunk count
```

## 17. Legacy Migration

Lazy migration is supported through upload/reindex/query-triggered reindex. Legacy chunks are not deleted before the new semantic index is ready.

## 18. Delete Cleanup

`VectorStore` exposes `deleteDocument()` and `deleteUserDocuments()`. `document-rag` tests verify document vector cleanup in the memory store. There is no dedicated server document-delete endpoint in the inspected code path, so UI delete cleanup remains an integration follow-up.

## 19. Health / Config

`/api/health` reports:

```json
{
  "semanticRag": {
    "embedding": {
      "provider": "...",
      "model": "...",
      "configured": true,
      "state": "configured"
    },
    "vectorStore": {
      "searchMode": "firestore_native_vector",
      "productionIndex": true
    },
    "defaultMode": "semantic",
    "productionReady": true
  }
}
```

Current local run reports provider `local-hash`, so production is not verified locally.

## 20. Semantic Evaluation Dataset

The evaluation suite now includes:

- Vietnamese assignment
- English assignment/reference
- Vietnamese announcement-style document
- English meeting/warehouse notice
- Mixed-language document
- Distractor document
- No-answer document
- Cross-user leakage document

## 21. Legacy vs Semantic Metrics

Latest local evaluation uses a deterministic mock multilingual semantic provider because no real embedding key is configured in this environment.

| Metric | Legacy | Semantic mock | Delta |
| --- | ---: | ---: | ---: |
| Recall@1 | 0.714 | 0.857 | +0.143 |
| Recall@3 | 0.857 | 1.000 | +0.143 |
| Recall@5 | 1.000 | 1.000 | 0.000 |
| MRR | 0.798 | 0.929 | +0.131 |
| No-answer Accuracy | 1.000 | 1.000 | 0.000 |
| Citation Source Accuracy | 1.000 | 1.000 | 0.000 |
| Cross-user Leakage | 0 | 0 | 0 |

## 22. Security Tests

Firestore rules still deny all client reads/writes to:

```text
documentVectors
```

Existing AI action, memory, calendar, and RAG tests continue to pass.

## 23. API Tests

Covered by:

```text
npm run test:document-rag
npm run test:semantic-rag
npm run test:semantic-rag:production
```

`test:semantic-rag:production` currently returns `productionVerified:false` because no real semantic provider key is configured locally.

## 24. Regression Tests

Passed:

```text
npm run test:ai-action-review
npm run test:ai-actions
npm run test:ai-server-actions
npm run test:calendar-agent
npm run test:ai-calendar-actions
npm run test:memory-service
npm run test:document-rag
npm run test:semantic-rag
```

## 25. Build

Passed:

```text
npm run build
```

## 26. Lint

Targeted P3.2 lint passed:

```text
npx eslint server/index.js server/utils/serverFirebase.js server/utils/documentIntelligence.js server/utils/embeddingProvider.js server/utils/vectorStore.js server/utils/retrievalService.js scripts/document-rag-test.mjs scripts/semantic-rag-eval.mjs scripts/semantic-rag-production-check.mjs
```

Full repo lint still fails with 41 existing problems outside P3.2, mainly React hook purity/set-state rules and old server script `process` globals.

## 27. Python Validation

Not verified due environment:

```text
py: not recognized
python: not recognized
ai-service/.venv/Scripts/python.exe: Access is denied
```

No P3.2 Python file was intentionally changed.

## 28. Performance

Document chunks are embedded once on reindex. Queries embed once per retrieval. Raw vectors stay server-side and are never sent to the frontend or LLM.

Firestore native vector query prevents production from relying on full-corpus Node cosine scans.

## 29. Cost Implications

Cost depends on selected hosted embedding provider. Expected shape:

```text
document chunks -> embed once per sourceHash/model version
query -> embed once per retrieval
```

Reindex skip avoids repeated embedding cost when content/model/index version is unchanged.

## 30. Production Verification

Current local production check:

```json
{
  "codeReady": true,
  "semanticProviderConfigured": false,
  "vectorIndexConfigured": true,
  "productionVerified": false
}
```

To verify production, configure real `RAG_EMBEDDING_*` env vars and run:

```text
REQUIRE_PRODUCTION_RAG=1 npm run test:semantic-rag:production
```

## 31. Known Limitations

- Real provider quality is not verified in this local environment because no real embedding key is configured.
- Firestore native vector search may require a deployed vector index in the Firebase project.
- UI document delete flow does not yet call a server authoritative document delete endpoint that can guarantee vector cleanup.
- Mock semantic eval proves orchestration and safety, not real-world embedding quality.

## 32. P4 Readiness

P4 Smart Data Analyst should wait until production semantic provider and Firestore vector index are verified with real credentials.

## Scorecard

| Area | Score | Evidence |
| --- | ---: | --- |
| Embedding Quality | 7/10 | Real provider hook is ready; real provider not configured locally |
| Cross-language Retrieval | 8/10 | Mock semantic eval passes cross-language cases |
| Vector Infrastructure | 8/10 | Firestore native vector path implemented |
| Retrieval Quality | 8/10 | Recall@5 1.0, MRR 0.929 on synthetic eval |
| Grounding | 9/10 | No-answer abstention preserved |
| Citation Reliability | 9/10 | Citation source accuracy 1.0 in eval |
| User Isolation | 10/10 | Cross-user leakage 0 |
| No-answer Safety | 9/10 | No-answer accuracy 1.0 |
| RAG Evaluation | 8/10 | Legacy-vs-semantic comparison and production probe added |
| Production Readiness | 6/10 | Code ready, not production verified without real env/index |

## Final Status

CODE READY: yes

SEMANTIC PROVIDER CONFIGURED: no, not in local environment

VECTOR INDEX CONFIGURED: code path yes, production index verification pending

PRODUCTION VERIFIED: no

P3.2 PRODUCTION SEMANTIC RAG STATUS: PARTIAL

P3 SEMANTIC RAG + DOCUMENT INTELLIGENCE: PARTIAL

NOT READY FOR P4

Blocker: configure and verify a real multilingual semantic embedding provider plus deployed Firestore vector index.
