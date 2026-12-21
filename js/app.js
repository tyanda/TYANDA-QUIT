import { loadData, saveData, isStorageAvailable } from "./storage.js";
import { renderTimer } from "./timer.js";
import { renderProgress, renderRecoveryTimeline } from "./progress.js";
import { renderJournal, initializeJournal } from "./journal.js";
import { initializeBackup } from "./backup.js";
import { initializeSos } from "./sos.js";

let data = loadData();

function updateStorageWarning(saved) {
    const warning = document.querySelector("#storageWarning");
    if (warning) warning.hidden = saved;
}

function persist({ notify = true } = {}) {
    const saved = saveData(data);
    updateStorageWarning(saved);
    if (!saved && notify) {
        window.alert("Не удалось сохранить данные. Проверь свободное место и настройки браузера.");
    }
    return saved;
}

function syncSettingsForm() {
    const last = document.querySelector("#last");
    const perDay = document.querySelector("#perDay");
    const perPack = document.querySelector("#perPack");
    const price = document.querySelector("#price");

    if (last) {
        const date = new Date(data.last);
        last.value = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
            .toISOString()
            .slice(0, 16);
    }
    if (perDay) perDay.value = data.perDay;
    if (perPack) perPack.value = data.perPack;
    if (price) price.value = data.price;
}

function render({ includeJournal = false } = {}) {
    const stats = renderTimer(data);
    renderProgress(stats.elapsedMs);
    if (includeJournal) renderJournal(data);
}

function initializeTabs() {
    const buttons = [...document.querySelectorAll("[data-tab]")];
    const panels = [...document.querySelectorAll("main > section[role='tabpanel']")];

    function activateTab(button, { focus = false } = {}) {
        const selectedTab = button.dataset.tab;

        for (const tabButton of buttons) {
            const isActive = tabButton === button;
            tabButton.classList.toggle("active", isActive);
            tabButton.setAttribute("aria-selected", String(isActive));
            tabButton.tabIndex = isActive ? 0 : -1;
        }

        for (const panel of panels) {
            panel.classList.toggle("hidden", panel.id !== selectedTab);
        }

        if (focus) button.focus();
        const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    }

    for (const button of buttons) {
        button.addEventListener("click", () => activateTab(button));

        button.addEventListener("keydown", event => {
            const currentIndex = buttons.indexOf(button);
            let nextIndex = currentIndex;

            if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % buttons.length;
            else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
            else if (event.key === "Home") nextIndex = 0;
            else if (event.key === "End") nextIndex = buttons.length - 1;
            else return;

            event.preventDefault();
            activateTab(buttons[nextIndex], { focus: true });
        });
    }
}

function initializeSettings() {
    document.querySelector("#save")?.addEventListener("click", () => {
        const lastValue = document.querySelector("#last")?.value;
        const date = new Date(lastValue);

        if (!lastValue || !Number.isFinite(date.getTime())) {
            window.alert("Укажи корректную дату и время последней сигареты.");
            return;
        }
        if (date.getTime() > Date.now()) {
            window.alert("Дата последней сигареты не может быть в будущем.");
            return;
        }

        data.last = date.toISOString();
        data.perDay = Math.min(80, Math.max(1, Math.round(Number(document.querySelector("#perDay")?.value) || 15)));
        data.perPack = Math.min(50, Math.max(1, Math.round(Number(document.querySelector("#perPack")?.value) || 20)));
        data.price = Math.min(10_000, Math.max(0, Number(document.querySelector("#price")?.value) || 0));

        if (persist()) {
            render();
            window.alert("Настройки сохранены.");
        }
    });
}

function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(error => {
            console.warn("TYANDA QUIT: service worker не зарегистрирован.", error);
        });
    });
}

function initializeApp() {
    syncSettingsForm();
    renderRecoveryTimeline();
    initializeTabs();
    initializeSettings();

    initializeJournal({
        getData: () => data,
        persist: () => persist({ notify: false }),
        onChange: () => render()
    });

    initializeBackup({
        getData: () => data,
        setData: restoredData => { data = restoredData; },
        persist: () => persist({ notify: false }),
        onRestore: () => {
            syncSettingsForm();
            render({ includeJournal: true });
        }
    });

    initializeSos();
    render({ includeJournal: true });
    updateStorageWarning(isStorageAvailable());
    if (!isStorageAvailable()) {
        const warning = document.querySelector("#storageWarning");
        if (!warning) {
            window.alert("Внимание: Safari не разрешил сохранить данные. Отсчёт может сброситься после закрытия приложения. Экспортируй резервную копию и проверь настройки сайта.");
        }
    }
    window.setInterval(render, 1000);
    registerServiceWorker();
}

initializeApp();
