import { createBackupPayload, parseBackup } from "./storage.js";

const MAX_BACKUP_BYTES = 1024 * 1024;

function downloadJson(payload) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `tyanda-quit-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function initializeBackup({ getData, setData, persist, onRestore }) {
    const exportButton = document.querySelector("#exportData");
    const importButton = document.querySelector("#importDataBtn");
    const fileInput = document.querySelector("#importData");

    exportButton?.addEventListener("click", () => {
        downloadJson(createBackupPayload(getData()));
    });

    importButton?.addEventListener("click", () => fileInput?.click());

    fileInput?.addEventListener("change", async () => {
        const file = fileInput.files?.[0];
        if (!file) return;

        try {
            if (file.size > MAX_BACKUP_BYTES) {
                throw new Error("Размер резервной копии превышает допустимый лимит 1 МБ.");
            }
            const text = await file.text();
            const restoredData = parseBackup(text);

            if (!window.confirm("Импорт заменит текущие данные приложения. Продолжить?")) return;

            const previousData = getData();
            setData(restoredData);

            if (!persist()) {
                setData(previousData);
                throw new Error("Не удалось сохранить копию в браузере. Текущие данные оставлены без изменений.");
            }

            onRestore?.(restoredData);
            window.alert("Резервная копия успешно восстановлена.");
        } catch (error) {
            window.alert(`Не удалось восстановить копию: ${error.message}`);
        } finally {
            fileInput.value = "";
        }
    });
}
