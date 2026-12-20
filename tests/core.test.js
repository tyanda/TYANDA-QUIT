import test from "node:test";
import assert from "node:assert/strict";
import { calculateStats, formatDuration } from "../js/timer.js";
import { createBackupPayload, normalizeData, parseBackup } from "../js/storage.js";

test("timer calculates elapsed time, avoided cigarettes and savings", () => {
    const now = Date.parse("2026-12-21T12:00:00.000Z");
    const data = {
        last: "2026-12-20T12:00:00.000Z",
        perDay: 20,
        perPack: 20,
        price: 10
    };
    const stats = calculateStats(data, now);
    assert.equal(stats.elapsedDays, 1);
    assert.equal(stats.cigarettesAvoided, 20);
    assert.equal(stats.moneySaved, 10);
});

test("duration formatter handles days and clock values", () => {
    assert.equal(formatDuration(90061), "1д 01:01:01");
    assert.equal(formatDuration(59), "0д 00:00:59");
});

test("normalization bounds settings and limits journal size", () => {
    const logs = Array.from({ length: 510 }, (_, index) => ({
        trigger: `T${index}`, level: 12, date: "date"
    }));
    const normalized = normalizeData({
        last: "2026-12-20T00:00:00.000Z",
        perDay: 999,
        perPack: -2,
        price: -5,
        logs
    });
    assert.equal(normalized.perDay, 80);
    assert.equal(normalized.perPack, 1);
    assert.equal(normalized.price, 0);
    assert.equal(normalized.logs.length, 500);
    assert.equal(normalized.logs[0].trigger, "T10");
    assert.equal(normalized.logs[0].level, 10);
});

test("backup round-trips normalized application data", () => {
    const source = {
        last: "2026-12-20T00:00:00.000Z",
        perDay: 12,
        perPack: 20,
        price: 9.5,
        logs: [{ trigger: "Stress", level: 7, date: "20.12.2026" }]
    };
    const payload = createBackupPayload(source);
    const restored = parseBackup(JSON.stringify(payload));
    assert.deepEqual(restored, normalizeData(source));
});

test("backup rejects an unknown application or version", () => {
    assert.throws(
        () => parseBackup(JSON.stringify({ app: "Other", version: 1, data: {} })),
        /не является резервной копией/
    );
});

test("backup rejects a future quit date", () => {
    const payload = {
        app: "TYANDA QUIT",
        version: 1,
        data: {
            last: "2999-01-01T00:00:00.000Z",
            perDay: 15,
            perPack: 20,
            price: 10,
            logs: []
        }
    };
    assert.throws(() => parseBackup(JSON.stringify(payload)), /некорректная дата отказа/);
});
