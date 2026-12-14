# TAMCAM AI — P3.1 Semantic Retrieval Hardening Report

## 1. Scope
P3.1 focused only on embeddings, vector storage, semantic retrieval orchestration, grounding, citation safety, reindexing, degraded fallback transparency, and evaluation.

## 2. Starting State
P3 was functional but only PARTIAL. Document classification, chunking, user isolation, citations, and grounded QA existed. Real semantic embeddings, production vector search, robust evaluation, and transparent fallback were missing.

## 3. P3 Report Availability
The requested file `docs/TAMCAM_P3_SEMANTIC_RAG_DOCUMENT_INTELLIGENCE_REPORT.md` was not present in `docs/` during inspection. Implementation was audited directly from source files.

## 4. Existing P3 Contracts Kept
The following contracts remain available: `documentClassification`, `documentMetadata`, `documentChunks`, `taskCandidates`, `citations`, `processingStatus`, `processingVersion`, and `sourceHash`.

## 5. Embedding Provider Decision
Added `server/utils/embeddingProvider.js` with a provider abstraction:
- `embedText(text)`
- `embedBatch(texts)`
- `getModelName()`
- `getDimensions()`
- `getVersion()`
- `getProviderName()`
- `isSemantic()`
- `getMode()`

## 6. Current Embedding Provider
Default provider remains local hash n-gram:
- provider: `local-hash`
- model: `tamcam-hash-ngram-multilingual-v1`
- dimensions: `64`
- mode: `degraded_lexical`

This is explicitly not treated as production semantic embedding.

## 7. Semantic Provider Hook
Added OpenAI-compatible embedding provider support via environment variables:
- `RAG_EMBEDDING_PROVIDER=openai-compatible`
- `RAG_EMBEDDING_API_KEY`
- `RAG_EMBEDDING_BASE_URL`
- `RAG_EMBEDDING_MODEL`
- `RAG_EMBEDDING_DIMENSIONS`
- `RAG_EMBEDDING_TIMEOUT_MS`
- `RAG_EMBEDDING_BATCH_SIZE`

## 8. Retry and Failure Handling
Embedding calls retry transient errors: `429`, `5xx`, timeout, network/fetch-like failures. Retries are bounded and do not loop indefinitely.

## 9. Vector Store
Added `server/utils/vectorStore.js` with:
- `upsertChunks`
- `search`
- `deleteDocument`
- `deleteUserDocuments`
- `getIndexVersion`

## 10. Vector Storage
Production path stores vectors in Firestore collection `documentVectors`. This is a persistent index, separate from user-facing `documents`.

## 11. Vector Store Limitation
Firestore storage still computes similarity in Node after metadata-filtered reads. This is better than scanning all document chunks from frontend documents, but it is not a true ANN/vector database.

## 12. User Isolation
Vector search filters by `userId` at query boundary. Optional `documentIds` filter is also applied before similarity scoring.

## 13. Firestore Rules
Added a deny-all client rule for `documentVectors`. This collection is server-authoritative only.

## 14. Reindex Flow
Added `POST /api/documents/reindex`. It:
- requires Firebase auth
- loads the document from Firestore
- verifies `document.userId`
- embeds chunks using configured provider
- upserts vector records
- updates `semanticIndex` metadata on the document

## 15. Lazy/Async Frontend Reindex
Chat upload and Analysis Result save now call reindex in the background after the document is saved. Upload flow does not fail if reindexing is unavailable.

## 16. Retrieval Orchestration
`retrieveRelevantChunks` now performs:
1. provider selection
2. query embedding
3. vector store search
4. metadata-filtered candidates
5. lexical boost/rerank
6. evidence sufficiency check
7. citation building
8. citation validation

## 17. Retrieval Modes
Responses now expose:
- `semantic`
- `degraded_lexical`
- `unavailable`

The app no longer silently pretends lexical fallback is semantic.

## 18. No-Evidence Policy
Degraded lexical mode now requires meaningful lexical overlap before `evidenceSufficient=true`. Hash similarity alone is not trusted as proof.

## 19. Citation Mapping
Citation objects are built from retrieved chunks and include:
- `citationId`
- `documentId`
- `fileName`
- `chunkId`
- `heading`
- `page`
- `lineStart`
- `score`

## 20. Citation Validation
Retrieval validates citation chunk IDs against the returned chunks. This prevents citation objects from referencing missing retrieved chunks.

## 21. Chat Fallback Transparency
`src/pages/Chat/Chat.jsx` now passes retrieval status into the AI service. `ai-service/app.py` includes `retrievalStatus` in chat context and instructs the model to reduce certainty when retrieval is degraded or unavailable.

## 22. Health Check
`/api/health` now reports:
- embedding provider
- embedding model
- embedding version
- vector store provider
- vector store index version
- `productionReady`

## 23. Evaluation Suite
Added `scripts/semantic-rag-eval.mjs` and `npm run test:semantic-rag`.

## 24. Evaluation Coverage
The suite covers:
- Vietnamese assignment deadline
- English reference retrieval
- Vietnamese announcement
- mixed meeting notes
- contract risk
- no-answer policy
- cross-user leakage guard

## 25. Evaluation Metrics
Current degraded lexical metrics:
- Recall@1: `0.8`
- Recall@3: `1`
- Recall@5: `1`
- MRR: `0.9`
- No-answer accuracy: `1`
- Citation source accuracy: `1`
- Cross-user leakage: `0`
- Retrieval mode: `degraded_lexical`

## 26. Regression Results
Passed:
- `npm run test:document-rag`
- `npm run test:semantic-rag`
- `npm run test:ai-action-review`
- `npm run test:ai-actions`
- `npm run test:ai-server-actions`
- `npm run test:calendar-agent`
- `npm run test:ai-calendar-actions`
- `npm run test:memory-service`
- `npm run build`
- targeted ESLint for P3.1 server/service files

Not fully verified:
- `python -m py_compile ai-service/app.py` could not run because global `python` is unavailable and `.venv` execution was denied by sandbox; escalation was rejected by the environment usage limit.
- Full `Chat.jsx` lint still has pre-existing React/purity and unused-variable issues unrelated to P3.1.

## 27. Production Readiness
P3.1 is not production semantic RAG yet. It is safer and more measurable than P3, but true PASS requires:
- a configured multilingual embedding provider
- a production vector index or managed vector database
- reindexing existing documents in production
- provider failure tests against the real provider
- stronger answer-level citation verification after LLM generation

## 28. P4 Readiness
NOT READY FOR P4.

Blockers:
1. Default retrieval mode is still `degraded_lexical`.
2. Firestore vector store is persistent but not ANN/vector-native.
3. Semantic provider is supported but not configured/verified.
4. Python syntax verification could not be completed in this environment.

P3.1 SEMANTIC RETRIEVAL STATUS: PARTIAL

