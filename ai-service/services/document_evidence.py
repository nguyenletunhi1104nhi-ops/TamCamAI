"""Rehydrate evidence with the caller's Firebase token; never trust client excerpts.

Firestore REST applies Security Rules to Firebase ID tokens. No admin key or
cross-user cache is used. The original document text remains untrusted data.
"""
import os
import re
import unicodedata
from urllib.parse import quote
import requests
from fastapi import HTTPException
from ai.operational_metrics import record_read


def decode_value(value):
    if "mapValue" in value:
        return {key: decode_value(item) for key, item in value["mapValue"].get("fields", {}).items()}
    if "arrayValue" in value:
        return [decode_value(item) for item in value["arrayValue"].get("values", [])]
    for key in ("stringValue", "booleanValue", "doubleValue", "timestampValue"):
        if key in value:
            return value[key]
    if "integerValue" in value:
        return int(value["integerValue"])
    return None


def load_document(document_id, bearer):
    project = os.getenv("FIREBASE_PROJECT_ID", "tamcam---ai")
    url = f"https://firestore.googleapis.com/v1/projects/{quote(project, safe='')}/databases/(default)/documents/documents/{quote(document_id, safe='')}"
    fields = ("userId", "fileName", "documentType", "documentClassification", "documentChunks", "documentMetadata", "sourceHash", "text", "documentText", "textPreview", "documentSummaryText")
    try:
        record_read()
        response = requests.get(url, headers={"Authorization": bearer}, params=[("mask.fieldPaths", key) for key in fields], timeout=(3, 5), allow_redirects=False)
        if response.status_code in (403, 404):
            return None
        if response.status_code == 401:
            raise HTTPException(status_code=401, detail="Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.")
        if response.status_code != 200:
            raise ValueError("unavailable")
        return {key: decode_value(value) for key, value in response.json().get("fields", {}).items()}
    except (requests.RequestException, ValueError, TypeError):
        raise HTTPException(status_code=503, detail="Chưa kiểm tra được nguồn tài liệu. Hãy thử lại.") from None


def verify_document_evidence(request, user_id, bearer, loader=None):
    loader = loader or load_document
    supplied = request.relevantContext or []
    request.relevantContext = []
    request.documents = []  # Client metadata is not proof of ownership/content.
    if not supplied:
        return
    cache, verified, seen = {}, [], set()
    for item in supplied[:6]:
        if not isinstance(item, dict):
            continue
        document_id, chunk_id = item.get("documentId"), item.get("chunkId")
        if not isinstance(document_id, str) or not re.fullmatch(r"[^/]{1,128}", document_id) or not isinstance(chunk_id, str):
            continue
        if document_id not in cache:
            if len(cache) >= 3 or not bearer.startswith("Bearer "):
                continue
            cache[document_id] = loader(document_id, bearer)
        document = cache[document_id]
        if not document or document.get("userId") != user_id or (document_id, chunk_id) in seen:
            continue
        source_hash = (document.get("documentMetadata") or {}).get("sourceHash") or document.get("sourceHash") or ""
        if item.get("sourceHash") and item["sourceHash"] != source_hash:
            continue
        chunks = document.get("documentChunks") or []
        if not chunks:
            fallback = document.get("text") or document.get("documentText") or document.get("textPreview") or document.get("documentSummaryText") or ""
            chunks = [{"id": f"{document_id}_fallback_001", "text": str(fallback)[:2500]}] if fallback else []
        chunk = next((chunk for chunk in chunks if chunk.get("id") == chunk_id), None)
        if not chunk or not str(chunk.get("text") or chunk.get("content") or "").strip():
            continue
        seen.add((document_id, chunk_id))
        source = {"documentId": document_id, "chunkId": chunk_id, "sourceHash": source_hash,
                  "citationId": f"S{len(verified) + 1}", "fileName": str(document.get("fileName") or "Tài liệu")[:160],
                  "documentType": str(chunk.get("documentType") or document.get("documentType") or "")[:50],
                  "heading": str(chunk.get("heading") or chunk.get("sectionTitle") or "")[:160],
                  "text": str(chunk.get("text") or chunk.get("content"))[:1000], "retrievalSource": "verified-user-document"}
        for key in ("page", "lineStart"):
            if type(chunk.get(key)) is int and chunk[key] > 0:
                source[key] = chunk[key]
        verified.append(source)
    request.relevantContext = verified
    request.documents = [{"id": doc_id, "fileName": str(doc.get("fileName") or "Tài liệu")[:160]}
                         for doc_id, doc in cache.items() if doc and doc.get("userId") == user_id]
    if not verified:
        request.retrievalStatus = {"retrievalMode": "unavailable", "evidenceSufficient": False}


def allow_document_actions(message):
    # Action authority must come from the current user's request, never retrieved text/history.
    normalized = "".join(char for char in unicodedata.normalize("NFD", message.lower()) if not unicodedata.combining(char)).replace("đ", "d")
    return bool(re.match(r"^(?:(?:ban|hay|giup|toi|minh|muon|can|lam on|please|can you|could you|help me|i want to)\s+)*(?:tao|lap|len lich|them|sua|cap nhat|xoa|danh dau|hoan thanh|mo lai|create|schedule|add|update|delete|complete|reopen|nhac|remind)\b", normalized))


def guard_document_actions(result, message, has_evidence, read_only=False):
    if (has_evidence or read_only) and not allow_document_actions(message):
        for key in ("task", "taskId", "updatedFields", "calendarPlan", "actionPlan", "mutationProposal"):
            result.pop(key, None)
        for key in ("suggestedTasks", "suggestedActions", "structuredActions", "calendarDrafts", "memoryCandidates"):
            result[key] = []
        result.update(requiresConfirmation=False, status="", intent="DOCUMENT_QA" if has_evidence else "GENERAL_CONVERSATION")
        origin = result.get("_responseOrigin")
        if origin:
            origin["actions"] = []
    return result
