const DURATION_SECONDS = 180;
const BREATH_PHASE_SECONDS = 4;

export function initializeSos() {
    const startButton = document.querySelector("#startSos");
    const timer = document.querySelector("#sosTimer");
    const breath = document.querySelector(".breath");
    const breathText = document.querySelector("#breathText");
    const groundButton = document.querySelector("#ground");
    const groundText = document.querySelector("#groundText");

    let intervalId = null;
    let remaining = DURATION_SECONDS;

    function renderTimer() {
        if (!timer) return;
        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;
        timer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    function stopExercise(completed = false) {
        if (intervalId !== null) {
            window.clearInterval(intervalId);
            intervalId = null;
        }

        breath?.classList.remove("active");
        if (startButton) {
            startButton.textContent = completed ? "Повторить упражнение" : "Начать 3 минуты";
        }
        if (breathText) {
            breathText.textContent = completed ? "Готово" : "Медленный вдох";
        }
    }

    startButton?.addEventListener("click", () => {
        if (intervalId !== null) {
            stopExercise();
            return;
        }

        remaining = DURATION_SECONDS;
        let elapsed = 0;
        breath?.classList.add("active");
        if (breathText) breathText.textContent = "Медленный вдох";
        if (startButton) startButton.textContent = "Остановить упражнение";
        renderTimer();

        intervalId = window.setInterval(() => {
            remaining -= 1;
            elapsed += 1;

            if (breathText) {
                const phase = Math.floor(elapsed / BREATH_PHASE_SECONDS) % 2;
                breathText.textContent = phase === 0 ? "Медленный вдох" : "Медленный выдох";
            }

            renderTimer();
            if (remaining <= 0) stopExercise(true);
        }, 1000);
    });

    groundButton?.addEventListener("click", () => {
        if (groundText) {
            groundText.textContent =
                "Назови про себя: 5 вещей, которые видишь; 4, которые ощущаешь; " +
                "3, которые слышишь; 2 запаха; 1 вкус.";
        }
    });

    renderTimer();
}
