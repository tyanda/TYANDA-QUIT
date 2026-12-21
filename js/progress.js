const MILESTONES = [
    { label: "20 минут", shortLabel: "20м", seconds: 1200 },
    { label: "1 день", shortLabel: "1 день", seconds: 86400 },
    { label: "3 дня", shortLabel: "3 дня", seconds: 259200 },
    { label: "7 дней", shortLabel: "7 дней", seconds: 604800 },
    { label: "30 дней", shortLabel: "30 дней", seconds: 2592000 },
    { label: "90 дней", shortLabel: "90 дней", seconds: 7776000 },
    { label: "1 год", shortLabel: "1 год", seconds: 31536000 }
];
const RECOVERY_STAGES = [
    { title: "Примерно через 20 минут", description: "Пульс и артериальное давление начинают возвращаться к обычному уровню." },
    { title: "В течение 12–24 часов", description: "Уровень угарного газа в крови снижается." },
    { title: "Через 2–12 недель", description: "Могут улучшаться кровообращение и функция лёгких." }
];
const SVG_NS = "http://www.w3.org/2000/svg";
const RADIUS = 39;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function getMilestoneProgress(elapsedSeconds) {
    const elapsed = Math.max(0, Number(elapsedSeconds) || 0);
    const nextIndex = MILESTONES.findIndex(item => elapsed < item.seconds);
    if (nextIndex === -1) return { percent: 100, next: null, remainingSeconds: 0, completedCount: MILESTONES.length };
    const previous = nextIndex === 0 ? 0 : MILESTONES[nextIndex - 1].seconds;
    const next = MILESTONES[nextIndex];
    const percent = Math.floor(Math.min(1, Math.max(0, (elapsed - previous) / (next.seconds - previous))) * 100);
    return { percent, next, remainingSeconds: Math.max(0, Math.ceil(next.seconds - elapsed)), completedCount: nextIndex };
}

function svgElement(name, attrs) {
    const node = document.createElementNS(SVG_NS, name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    return node;
}

function createRing(label, centerText, ratio, complete = false, large = false) {
    const wrapper = document.createElement("div");
    wrapper.className = large ? "progress-summary-ring" : "milestone";
    const svg = svgElement("svg", { viewBox: "0 0 100 100", class: "progress-ring", role: "img",
        "aria-label": label + ": " + (complete ? "достигнуто" : Math.round(ratio * 100) + " процентов") });
    svg.append(svgElement("circle", { cx: 50, cy: 50, r: RADIUS, fill: "none", class: "progress-ring-track", "stroke-width": 7 }));
    svg.append(svgElement("circle", { cx: 50, cy: 50, r: RADIUS, fill: "none",
        class: complete ? "progress-ring-value is-complete" : "progress-ring-value",
        "stroke-width": 7, "stroke-linecap": "round", "stroke-dasharray": CIRCUMFERENCE,
        "stroke-dashoffset": CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, ratio))),
        transform: "rotate(-90 50 50)" }));
    const text = svgElement("text", { x: 50, y: 55, "text-anchor": "middle", class: "progress-ring-center" });
    text.textContent = centerText;
    svg.append(text);
    const caption = document.createElement("span");
    caption.className = "milestone-label";
    caption.textContent = label;
    wrapper.append(svg, caption);
    return wrapper;
}

function formatRemaining(seconds) {
    if (seconds < 3600) return Math.ceil(seconds / 60) + " мин";
    if (seconds < 86400) return Math.floor(seconds / 3600) + " ч " + Math.floor((seconds % 3600) / 60) + " мин";
    return Math.floor(seconds / 86400) + " д " + Math.floor((seconds % 86400) / 3600) + " ч";
}

export function renderMilestones(elapsedMs) {
    const container = document.querySelector("#milestones");
    if (!container) return;
    const elapsed = Math.floor(Math.max(0, elapsedMs) / 1000);
    const progress = getMilestoneProgress(elapsed);
    const fragment = document.createDocumentFragment();
    const summary = document.createElement("div");
    summary.className = "progress-summary";

    if (progress.next) {
        summary.append(createRing("Следующая цель", progress.percent + "%", progress.percent / 100, false, true));
        const details = document.createElement("div");
        details.className = "progress-summary-details";
        const eyebrow = document.createElement("span");
        eyebrow.className = "eyebrow";
        eyebrow.textContent = "Следующая цель";
        const title = document.createElement("strong");
        title.textContent = progress.next.label;
        const remaining = document.createElement("span");
        remaining.className = "muted";
        remaining.textContent = "Осталось " + formatRemaining(progress.remainingSeconds);
        details.append(eyebrow, title, remaining);
        summary.append(details);
    } else {
        summary.append(createRing("Все рубежи пройдены", "100%", 1, true, true));
        const details = document.createElement("div");
        details.className = "progress-summary-details";
        const title = document.createElement("strong");
        title.textContent = "Год без сигарет";
        const remaining = document.createElement("span");
        remaining.className = "muted";
        remaining.textContent = "Все основные рубежи достигнуты";
        details.append(title, remaining);
        summary.append(details);
    }

    const grid = document.createElement("div");
    grid.className = "milestones-grid";
    MILESTONES.forEach((milestone, index) => {
        const previous = index === 0 ? 0 : MILESTONES[index - 1].seconds;
        const reached = elapsed >= milestone.seconds;
        const ratio = reached ? 1 : Math.min(1, Math.max(0, (elapsed - previous) / (milestone.seconds - previous)));
        grid.append(createRing(milestone.shortLabel, reached ? "✓" : Math.floor(ratio * 100) + "%", ratio, reached));
    });
    fragment.append(summary, grid);
    container.replaceChildren(fragment);
}

export function renderRecoveryTimeline() {
    const container = document.querySelector("#recoveryTimeline");
    if (!container) return;
    const fragment = document.createDocumentFragment();
    RECOVERY_STAGES.forEach(stage => {
        const row = document.createElement("div");
        row.className = "recovery-stage";
        const title = document.createElement("strong");
        title.textContent = stage.title;
        const description = document.createElement("p");
        description.className = "muted";
        description.textContent = stage.description;
        row.append(title, description);
        fragment.append(row);
    });
    container.replaceChildren(fragment);
}

export function renderProgress(elapsedMs) {
    renderMilestones(elapsedMs);
}
