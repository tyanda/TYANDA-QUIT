export const STORAGE_KEY = "tyandaQuit";

export const DEFAULT_DATA = Object.freeze({
    last: new Date().toISOString(),
    perDay: 15,
    perPack: 20,
    price: 10,
    logs: []
});

let storageAvailable = true;

export function isStorageAvailable() {
    return storageAvailable;
}

function isValidDate(value) {
    if (typeof value !== "string" || !value.trim()) return false;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && date.getTime() <= Date.now();
}

function normalizeLog(entry) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
    const trigger = String(entry.trigger ?? "Другое").slice(0, 80);
    const date = String(entry.date ?? "").slice(0, 80);
    const level = Math.min(10, Math.max(1, Math.round(Number(entry.level) || 1)));
    return { trigger, date, level };
}

export function normalizeData(raw = {}) {
    const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const last = isValidDate(source.last) ? new Date(source.last).toISOString() : DEFAULT_DATA.last;
    const logs = Array.isArray(source.logs) ? source.logs.map(normalizeLog).filter(Boolean).slice(-500) : [];
    return {
        last,
        perDay: Math.min(80, Math.max(1, Math.round(Number(source.perDay) || DEFAULT_DATA.perDay))),
        perPack: Math.min(50, Math.max(1, Math.round(Number(source.perPack) || DEFAULT_DATA.perPack))),
        price: Math.min(10000, Math.max(0, Number(source.price) || 0)),
        logs
    };
}

function writeAndVerify(data) {
    const serialized = JSON.stringify(normalizeData(data));
    localStorage.setItem(STORAGE_KEY, serialized);
    if (localStorage.getItem(STORAGE_KEY) !== serialized) {
        throw new Error("Проверка сохранённых данных не пройдена.");
    }
    storageAvailable = true;
    return true;
}

export function loadData() {
    let stored;
    try {
        stored = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
        storageAvailable = false;
        console.error("TYANDA QUIT: постоянное хранилище недоступно.", error);
        return normalizeData(DEFAULT_DATA);
    }

    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || !isValidDate(parsed.last)) {
                throw new Error("Сохранённые данные имеют неверную структуру или дату.");
            }
            const normalized = normalizeData(parsed);
            try {
                writeAndVerify(normalized);
            } catch (error) {
                storageAvailable = false;
                console.error("TYANDA QUIT: не удалось подтвердить сохранение данных.", error);
            }
            return normalized;
        } catch (error) {
            // Never replace an unreadable record with a fresh timestamp: preserve it for recovery.
            storageAvailable = false;
            console.error("TYANDA QUIT: сохранённые данные повреждены и не были перезаписаны.", error);
            return normalizeData(DEFAULT_DATA);
        }
    }

    const initialData = normalizeData(DEFAULT_DATA);
    try {
        writeAndVerify(initialData);
    } catch (error) {
        storageAvailable = false;
        console.error("TYANDA QUIT: не удалось создать начальную запись.", error);
    }
    return initialData;
}

export function saveData(data) {
    try {
        return writeAndVerify(data);
    } catch (error) {
        storageAvailable = false;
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
    if (!payload || payload.app !== "TYANDA QUIT" || payload.version !== 1 ||
        !payload.data || typeof payload.data !== "object" || Array.isArray(payload.data)) {
        throw new Error("Файл не является резервной копией TYANDA QUIT версии 1.");
    }
    const source = payload.data;
    if (!isValidDate(source.last)) {
        throw new Error("В резервной копии указана некорректная дата отказа.");
    }
    if (!Number.isFinite(Number(source.perDay)) || Number(source.perDay) < 1 ||
        !Number.isFinite(Number(source.perPack)) || Number(source.perPack) < 1 ||
        !Number.isFinite(Number(source.price)) || Number(source.price) < 0 ||
        (source.logs !== undefined && !Array.isArray(source.logs))) {
        throw new Error("Резервная копия содержит некорректные данные.");
    }
    return normalizeData(source);
}
