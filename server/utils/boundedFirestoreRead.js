import { observeDatabaseRead } from './operationalMetrics.js';

export class ContextReadLimitError extends Error {
  constructor() {
    super('Dữ liệu vượt giới hạn đọc an toàn. Hãy thu hẹp phạm vi yêu cầu.');
    this.code = 'CONTEXT_READ_LIMIT';
    this.statusCode = 422;
  }
}

// No orderBy on optional timestamps: legacy records without those fields must
// remain visible. Firestore's default document-ID ordering supports this cursor.
// Never return a silently truncated dataset that could produce false totals.
export async function readBoundedQuery(baseQuery, { pageSize = 50, maxDocuments = 2000, maxBytes = 8 * 1024 * 1024, map = value => value } = {}) {
  if (![pageSize, maxDocuments, maxBytes].every(Number.isSafeInteger) || pageSize < 1 || pageSize > 200 || maxDocuments < 1 || maxDocuments > 10000 || maxBytes < 1) throw new TypeError('Invalid read budget');
  const result = []; let cursor = null, bytes = 0;
  while (true) {
    const remaining = maxDocuments - result.length;
    const count = Math.min(pageSize, remaining + 1);
    const query = (cursor ? baseQuery.startAfter(cursor) : baseQuery).limit(count);
    const snapshot = await observeDatabaseRead(() => query.get());
    for (const document of snapshot.docs) {
      const value = { ...document.data(), id: document.id };
      bytes += Buffer.byteLength(JSON.stringify(value), 'utf8');
      if (result.length >= maxDocuments || bytes > maxBytes) throw new ContextReadLimitError();
      result.push(map(value));
    }
    if (snapshot.docs.length < count) return result;
    cursor = snapshot.docs.at(-1);
  }
}
