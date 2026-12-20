export function calculateStats(data, now = Date.now()) {
    const lastTimestamp = new Date(data.last).getTime();
    const elapsedMs = Number.isFinite(lastTimestamp) ? Math.max(0, now - lastTimestamp) : 0;
    const elapsedDays = elapsedMs / 86_400_000;
    const cigarettesAvoided = Math.floor(elapsedDays * data.perDay);
    const moneySaved = elapsedDays * (data.perDay / data.perPack) * data.price;

    return {
        elapsedMs,
        elapsedDays,
        cigarettesAvoided,
        moneySaved,
        totalSeconds: Math.floor(elapsedMs / 1000)
    };
}

export function formatDuration(totalSeconds) {
    const days = Math.floor(totalSeconds / 86_400);
    const hours = Math.floor((totalSeconds % 86_400) / 3_600);
    const minutes = Math.floor((totalSeconds % 3_600) / 60);
    const seconds = totalSeconds % 60;

    return `${days}д ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function renderTimer(data) {
    const stats = calculateStats(data);
    const timer = document.querySelector("#timer");
    const saved = document.querySelector("#saved");
    const avoided = document.querySelector("#avoided");

    if (timer) timer.textContent = formatDuration(stats.totalSeconds);

    if (saved) {
        saved.textContent = new Intl.NumberFormat("ru-RU", {
            style: "currency",
            currency: "EUR"
        }).format(stats.moneySaved);
    }

    if (avoided) {
        avoided.textContent = new Intl.NumberFormat("ru-RU").format(stats.cigarettesAvoided);
    }

    return stats;
}
