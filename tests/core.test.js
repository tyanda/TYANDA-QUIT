import test from "node:test";
import assert from "node:assert/strict";
import { calculateStats, formatDuration } from "../js/timer.js";
import { createBackupPayload, normalizeData, parseBackup, loadData, saveData, isStorageAvailable, STORAGE_KEY } from "../js/storage.js";
import { getMilestoneProgress } from "../js/progress.js";

test("timer calculates elapsed time, avoided cigarettes and savings", () => {
    const now = Date.parse("2026-12-21T12:00:00.000Z");
    const stats = calculateStats({ last: "2026-12-20T12:00:00.000Z", perDay: 20, perPack: 20, price: 10 }, now);
    assert.equal(stats.elapsedDays, 1);
    assert.equal(stats.cigarettesAvoided, 20);
    assert.equal(stats.moneySaved, 10);
});

test("duration formatter handles days and clock values", () => {
    assert.equal(formatDuration(90061), "1д 01:01:01");
    assert.equal(formatDuration(59), "0д 00:00:59");
});

test("milestone progress points to the next goal and calculates remaining time", () => {
    const progress = getMilestoneProgress(720);
    assert.equal(progress.next.label, "20 минут");
    assert.equal(progress.percent, 60);
    assert.equal(progress.remainingSeconds, 480);
    assert.equal(progress.completedCount, 0);
});

test("milestone progress marks completed milestones and handles the final goal", () => {
    const afterDay = getMilestoneProgress(86400);
    assert.equal(afterDay.completedCount, 2);
    assert.equal(afterDay.next.label, "3 дня");
    assert.equal(afterDay.percent, 0);
    const afterYear = getMilestoneProgress(31536000);
    assert.equal(afterYear.percent, 100);
    assert.equal(afterYear.next, null);
    assert.equal(afterYear.completedCount, 7);
});

test("first launch persists the initial quit timestamp for the next session", () => {
    const values = new Map();
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        value: {
            getItem: key => values.has(key) ? values.get(key) : null,
            setItem: (key, value) => values.set(key, value)
        }
    });

    try {
        const first = loadData();
        const stored = JSON.parse(values.get(STORAGE_KEY));
        assert.equal(stored.last, first.last);

        const second = loadData();
        assert.equal(second.last, first.last);
        assert.equal(isStorageAvailable(), true);
    } finally {
        if (original) Object.defineProperty(globalThis, "localStorage", original);
        else delete globalThis.localStorage;
    }
});

test("storage failure is reported instead of silently claiming data was saved", () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const originalError = console.error;
    Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        value: {
            getItem: () => null,
            setItem: () => { throw new Error("storage blocked"); }
        }
    });
    console.error = () => {};

    try {
        assert.equal(saveData({ last: "2026-12-20T00:00:00.000Z" }), false);
        assert.equal(isStorageAvailable(), false);
        loadData();
        assert.equal(isStorageAvailable(), false);
    } finally {
        console.error = originalError;
        if (original) Object.defineProperty(globalThis, "localStorage", original);
        else delete globalThis.localStorage;
    }
});

test("normalization bounds settings and limits journal size", () => {
    const logs = Array.from({ length: 510 }, (_, index) => ({ trigger: "T" + index, level: 12, date: "date" }));
    const normalized = normalizeData({ last: "2026-12-20T00:00:00.000Z", perDay: 999, perPack: -2, price: -5, logs });
    assert.equal(normalized.perDay, 80);
    assert.equal(normalized.perPack, 1);
    assert.equal(normalized.price, 0);
    assert.equal(normalized.logs.length, 500);
    assert.equal(normalized.logs[0].trigger, "T10");
    assert.equal(normalized.logs[0].level, 10);
});

test("backup round-trips normalized application data", () => {
    const source = { last: "2026-12-20T00:00:00.000Z", perDay: 12, perPack: 20, price: 9.5, logs: [{ trigger: "Stress", level: 7, date: "20.12.2026" }] };
    assert.deepEqual(parseBackup(JSON.stringify(createBackupPayload(source))), normalizeData(source));
});

test("backup rejects an unknown application or version", () => {
    assert.throws(() => parseBackup(JSON.stringify({ app: "Other", version: 1, data: {} })), /не является резервной копией/);
});

test("backup rejects a future quit date", () => {
    const payload = { app: "TYANDA QUIT", version: 1, data: { last: "2999-01-01T00:00:00.000Z", perDay: 15, perPack: 20, price: 10, logs: [] } };
    assert.throws(() => parseBackup(JSON.stringify(payload)), /некорректная дата отказа/);
});


test("corrupted stored data is preserved and never replaced with a fresh quit timestamp", () => {
    const corrupt = "{broken-json";
    const values = new Map([[STORAGE_KEY, corrupt]]);
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const originalError = console.error;
    Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        value: {
            getItem: key => values.get(key) ?? null,
            setItem: (key, value) => values.set(key, value)
        }
    });
    console.error = () => {};

    try {
        const data = loadData();
        assert.equal(values.get(STORAGE_KEY), corrupt);
        assert.equal(isStorageAvailable(), false);
        assert.ok(Number.isFinite(new Date(data.last).getTime()));
    } finally {
        console.error = originalError;
        if (original) Object.defineProperty(globalThis, "localStorage", original);
        else delete globalThis.localStorage;
    }
});

test("backup rejects malformed settings instead of silently replacing them with defaults", () => {
    const payload = {
        app: "TYANDA QUIT",
        version: 1,
        data: { last: "2026-12-20T00:00:00.000Z", perDay: "bad", perPack: 20, price: 10, logs: [] }
    };
    assert.throws(() => parseBackup(JSON.stringify(payload)), /некорректные данные/);
});
