export const STORAGE_KEY = "tyandaQuit";

export const DEFAULT_DATA = Object.freeze({
    last: new Date().toISOString(),
    perDay: 15,
    perPack: 20,
    price: 10,
    logs: []
});

function isValidDate(value) {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && date.getTime() <= Date.now();
}

function normalizeLog(entry) {
    if (!entry || typeof entry !== "object") {
        return null;
    }

    const trigger = String(entry.trigger ?? "Другое").slice(0, 80);
    const date = String(entry.date ?? "").slice(0, 80);
    const level = Math.min(10, Math.max(1, Math.round(Number(entry.level) || 1)));

    return { trigger, date, level };
}

export function normalizeData(raw = {}) {
    const source = raw && typeof raw === "object" ? raw : {};
    const last = isValidDate(source.last) ? new Date(source.last).toISOString() : DEFAULT_DATA.last;

    const logs = Array.isArray(source.logs)
        ? source.logs.map(normalizeLog).filter(Boolean).slice(-500)
        : [];

    return {
        last,
        perDay: Math.min(80, Math.max(1, Math.round(Number(source.perDay) || DEFAULT_DATA.perDay))),
        perPack: Math.min(50, Math.max(1, Math.round(Number(source.perPack) || DEFAULT_DATA.perPack))),
        price: Math.min(10000, Math.max(0, Number(source.price) || 0)),
        logs
    };
}

export function loadData() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) return normalizeData(JSON.parse(stored));

        // First launch: persist the initial timestamp so reopening the app
        // does not restart the quit timer.
        const initialData = normalizeData(DEFAULT_DATA);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initialData));
        return initialData;
    } catch (error) {
        console.warn("TYANDA QUIT: не удалось прочитать локальные данные.", error);
        return normalizeData(DEFAULT_DATA);
    }
}

export function saveData(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeData(data)));
        return true;
    } catch (error) {
        console.error("TYANDA QUIT: не удалось сохранить данные.", error);
        return false;
    }
}

export function createBackupPayload(data) {
    return {
        app: "TYANDA QUIT",
        version: 1,
        exportedAt: new Date().toISOString(),
        data: normalizeData(data)
    };
}

export function parseBackup(text) {
    const payload = JSON.parse(text);

    if (payload?.app !== "TYANDA QUIT" || payload?.version !== 1 || !payload?.data) {
        throw new Error("Файл не является резервной копией TYANDA QUIT версии 1.");
    }

    if (!isValidDate(payload.data.last)) {
        throw new Error("В резервной копии указана некорректная дата отказа.");
    }

    return normalizeData(payload.data);
}
