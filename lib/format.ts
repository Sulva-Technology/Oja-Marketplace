const ngn = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 2 });
export const naira = (n: number | null | undefined) => ngn.format(Number(n ?? 0));

export const initials = (name?: string | null) =>
    (name ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '?';

export const formatDate = (iso: string | null | undefined, withTime = false) =>
    iso
        ? new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) })
        : '—';

export const PASSWORD_HINT = 'At least 8 characters, with a letter and a number';
export const passwordOk = (p: string) => /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(p);
