const MILESTONES = [
    { label: "20 минут", seconds: 20 * 60 },
    { label: "1 день", seconds: 24 * 60 * 60 },
    { label: "3 дня", seconds: 3 * 24 * 60 * 60 },
    { label: "7 дней", seconds: 7 * 24 * 60 * 60 },
    { label: "30 дней", seconds: 30 * 24 * 60 * 60 },
    { label: "90 дней", seconds: 90 * 24 * 60 * 60 },
    { label: "1 год", seconds: 365 * 24 * 60 * 60 }
];

const RECOVERY_STAGES = [
    {
        title: "Примерно через 20 минут",
        description: "Пульс и артериальное давление начинают возвращаться к обычному уровню."
    },
    {
        title: "В течение 12–24 часов",
        description: "Уровень угарного газа в крови снижается."
    },
    {
        title: "Через 2–12 недель",
        description: "Могут улучшаться кровообращение и функция лёгких."
    }
];

function createMilestoneRow(label, complete) {
    const row = document.createElement("div");
    row.className = "milestone";

    const name = document.createElement("span");
    name.textContent = label;

    const status = document.createElement("span");
    status.className = complete ? "done" : "muted";
    status.textContent = complete ? "Достигнуто" : "Впереди";

    row.append(name, status);
    return row;
}

export function renderMilestones(elapsedMs) {
    const container = document.querySelector("#milestones");
    if (!container) return;

    const elapsedSeconds = Math.floor(elapsedMs / 1000);
    const fragment = document.createDocumentFragment();

    for (const milestone of MILESTONES) {
        fragment.append(createMilestoneRow(
            milestone.label,
            elapsedSeconds >= milestone.seconds
        ));
    }

    container.replaceChildren(fragment);
}

export function renderRecoveryTimeline() {
    const container = document.querySelector("#recoveryTimeline");
    if (!container) return;

    const fragment = document.createDocumentFragment();

    for (const stage of RECOVERY_STAGES) {
        const row = document.createElement("div");
        row.className = "recovery-stage";

        const title = document.createElement("strong");
        title.textContent = stage.title;

        const description = document.createElement("p");
        description.className = "muted";
        description.textContent = stage.description;

        row.append(title, description);
        fragment.append(row);
    }

    container.replaceChildren(fragment);
}

export function renderProgress(elapsedMs) {
    renderMilestones(elapsedMs);
    renderRecoveryTimeline();
}
