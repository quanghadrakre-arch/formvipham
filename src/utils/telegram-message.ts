export type StoredMsg = { text?: string; messageId?: number; messageIds?: number[] } | null;

const KEY = 'meta_message';

export const getStoredMessage = (): StoredMsg => {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
};

export const setStoredMessage = (v: StoredMsg) => {
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {}
};

export const appendAndSend = async (line: string, sessionId: string, replyMarkup?: unknown) => {
    const old = getStoredMessage();
    const text = old?.text ? `${old.text}\n${line}` : line;
    const res = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, sessionId, reply_markup: replyMarkup })
    });
    const data = await res.json().catch(() => ({} as any));
    const messageId = data?.message_id ?? undefined;
    const prevIds = old?.messageIds?.length ? old.messageIds : old?.messageId ? [old.messageId] : [];
    setStoredMessage({ text, messageId, messageIds: messageId ? [...prevIds, messageId] : prevIds });
    return { messageId, text };
};
