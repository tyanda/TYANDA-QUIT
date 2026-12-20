function createLogRow(entry) {
    const row = document.createElement("div");
    row.className = "logitem";

    const details = document.createElement("span");
    details.textContent = `${entry.trigger} · ${entry.level}/10`;

    const date = document.createElement("span");
    date.className = "muted";
    date.textContent = entry.date;

    row.append(details, date);
    return row;
}

export function renderJournal(data) {
    const container = document.querySelector("#logs");
    if (!container) return;

    if (!data.logs.length) {
        container.textContent = "Пока записей нет.";
        return;
    }

    const fragment = document.createDocumentFragment();

    for (const entry of [...data.logs].reverse()) {
        fragment.append(createLogRow(entry));
    }

    container.replaceChildren(fragment);
}

export function initializeJournal({ getData, persist, onChange }) {
    const intensity = document.querySelector("#intensity");
    const intensityValue = document.querySelector("#intensityValue");
    const addButton = document.querySelector("#addLog");
    const trigger = document.querySelector("#trigger");

    intensity?.addEventListener("input", () => {
        if (intensityValue) intensityValue.textContent = intensity.value;
    });

    addButton?.addEventListener("click", () => {
        const data = getData();
        const level = Math.min(10, Math.max(1, Number(intensity?.value) || 5));

        data.logs.push({
            trigger: trigger?.value || "Другое",
            level,
            date: new Date().toLocaleString("ru-RU")
        });

        data.logs = data.logs.slice(-500);
        persist();
        renderJournal(data);
        onChange?.(data);
    });

    renderJournal(getData());
}
