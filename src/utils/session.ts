export const getSessionId = (): string => {
    if (typeof window === 'undefined') return '';
    try {
        const key = 'fp_session_id';
        let id = localStorage.getItem(key);
        if (!id) {
            id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
            localStorage.setItem(key, id);
        }
        return id;
    } catch {
        return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    }
};
