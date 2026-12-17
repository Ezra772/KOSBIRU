export function formatDuration(seconds: number | null | undefined): string {
    if (seconds === null || seconds === undefined || Number.isNaN(seconds)) {
        return '0:00';
    }
    const total = Math.max(0, Math.round(seconds));
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;

    if (hrs > 0) {
        return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number | null | undefined): string {
    if (!bytes || bytes <= 0) {
        return '0 B';
    }
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / 1024 ** index;
    return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDateId(iso: string | null | undefined): string {
    if (!iso) {
        return '';
    }
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return iso;
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(parsed);
}

export function formatDateTimeId(iso: string | null | undefined): string {
    if (!iso) {
        return '';
    }
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return iso;
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(parsed);
}

export function getXsrfToken(): string | null {
    if (typeof document === 'undefined') {
        return null;
    }
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
}

export function getCsrfToken(): string | null {
    if (typeof document === 'undefined') {
        return null;
    }
    return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content || null;
}

export function getCsrfHeaders(): Record<string, string> {
    const xsrfToken = getXsrfToken();
    if (xsrfToken) {
        return { 'X-XSRF-TOKEN': xsrfToken };
    }

    const csrfToken = getCsrfToken();
    if (csrfToken) {
        return { 'X-CSRF-TOKEN': csrfToken };
    }

    return {};
}
