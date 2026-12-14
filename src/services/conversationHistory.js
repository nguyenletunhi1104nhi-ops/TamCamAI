import { collection, query, where, limit, startAfter, getDocs, doc, getDoc } from 'firebase/firestore';

export const CONVERSATION_PAGE_SIZE = 30;
const PAGE_BYTES = 8 * 1024 * 1024;
export async function readConversationPage({ db, userId, cursor = null, activeId = '', isCurrent = () => true }) {
  if (!userId) throw new TypeError('An authenticated account is required');
  if (typeof activeId !== 'string' || activeId.includes('/')) throw new TypeError('Invalid conversation ID');
  const current = () => { if (!isCurrent()) throw new DOMException('Conversation scope changed', 'AbortError'); };
  current();
  const constraints = [where('userId', '==', userId), ...(cursor ? [startAfter(cursor)] : []), limit(CONVERSATION_PAGE_SIZE + 1)];
  const snapshot = await getDocs(query(collection(db, 'chatConversations'), ...constraints));
  current();
  let bytes = 0;
  const read = item => {
    const value = { ...item.data(), id: item.id };
    if (value.userId !== userId) throw new Error('Conversation ownership mismatch');
    return value;
  };
  const sizeOf = value => new TextEncoder().encode(JSON.stringify(value)).length;
  const pageDocs = [], items = [];
  for (const item of snapshot.docs.slice(0, CONVERSATION_PAGE_SIZE)) {
    const value = read(item), size = sizeOf(value);
    if (size > PAGE_BYTES) throw new Error('Conversation exceeds safe read budget');
    if (bytes + size > PAGE_BYTES) break;
    pageDocs.push(item); items.push(value); bytes += size;
  }
  // A stored active conversation may be outside the first ID-ordered page.
  // Fetch just that document; do not scan history or omit legacy timestamps.
  if (!cursor && activeId && !items.some(item => item.id === activeId)) {
    const selected = await getDoc(doc(db, 'chatConversations', activeId)); current();
    if (selected.exists()) {
      const value = read(selected), size = sizeOf(value);
      if (size > PAGE_BYTES) throw new Error('Conversation exceeds safe read budget');
      while (bytes + size > PAGE_BYTES && items.length) { bytes -= sizeOf(items.pop()); pageDocs.pop(); }
      items.push(value);
    }
  }
  return { items, cursor: pageDocs.at(-1) || cursor, hasMore: snapshot.docs.length > pageDocs.length };
}
