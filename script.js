// Ключ локального сховища
const STORAGE_KEY = "lab12-kanban-tasks";

// Початковий масив завдань
const initialTasks = [
    {
        id: "1",
        title: "Підготувати звіт",
        column: "todo"
    },
    {
        id: "2",
        title: "Виконати практичну роботу",
        column: "todo"
    },
    {
        id: "3",
        title: "Розробити вебзастосунок",
        column: "progress"
    },
    {
        id: "4",
        title: "Ознайомитися із завданням",
        column: "done"
    }
];

const columns = ["todo", "progress", "done"];

let draggedTaskId = null;

// Завантаження завдань
function loadTasks() {
    try {
        const savedTasks = localStorage.getItem(STORAGE_KEY);

        if (savedTasks !== null) {
            const data = JSON.parse(savedTasks);

            if (
                Array.isArray(data) &&
                data.every(task =>
                    typeof task.id === "string" &&
                    typeof task.title === "string" &&
                    columns.includes(task.column)
                )
            ) {
                return data;
            }
        }
    } catch (error) {
        console.error("Помилка завантаження даних:", error);
    }

    return initialTasks.map(task => ({ ...task }));
}

// Поточний стан застосунку
let tasks = loadTasks();

// Збереження завдань
function saveTasks() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(tasks)
        );
    } catch (error) {
        console.error("Помилка збереження даних:", error);
        alert("Не вдалося зберегти завдання.");
    }
}

// Скидання підсвічування колонок
function clearHighlights() {
    document.querySelectorAll(".column")
        .forEach(column => {
            column.classList.remove("drag-over");
        });
}

// Створення картки завдання
function createTaskCard(task) {
    const card = document.createElement("article");

    card.className = "task-card";
    card.dataset.id = task.id;
    card.textContent = task.title;
    card.draggable = true;

    // Початок перенесення картки
    card.addEventListener("dragstart", function (event) {

        draggedTaskId = task.id;

        event.dataTransfer.setData("text/plain", task.id);
        event.dataTransfer.effectAllowed = "move";

        card.classList.add("dragging");
    });

    // Завершення перенесення
    card.addEventListener("dragend", function () {

        card.classList.remove("dragging");

        draggedTaskId = null;

        clearHighlights();
    });

    return card;
}

// Динамічне відображення дошки
function renderBoard() {

    columns.forEach(column => {
        document.getElementById(column).replaceChildren();
    });

    tasks.forEach(task => {
        const card = createTaskCard(task);

        const taskList =
            document.getElementById(task.column);

        taskList.appendChild(card);
    });
}

// Пошук HTML-елемента картки за ID
function findTaskCard(taskId) {
    return Array.from(
        document.querySelectorAll(".task-card")
    ).find(card => card.dataset.id === taskId);
}

// Анімація переміщення картки
function animateTaskMove(card, oldPosition) {

    if (
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) {
        return;
    }

    // Координати картки після переміщення
    const newPosition = card.getBoundingClientRect();

    // Різниця між старим і новим положенням
    const deltaX = oldPosition.left - newPosition.left;
    const deltaY = oldPosition.top - newPosition.top;

    if (deltaX === 0 && deltaY === 0) {
        return;
    }

    // Тимчасове вимкнення переходу
    card.style.transition = "none";

    // Повернення картки у початкову візуальну позицію
    card.style.transform =
        `translate(${deltaX}px, ${deltaY}px)`;

    // Оновлення стилів браузером
    card.getBoundingClientRect();

    // Відновлення CSS-переходу
    card.style.removeProperty("transition");

    // Плавне переміщення до нової позиції
    card.style.transform = "translate(0px, 0px)";

    // Очищення тимчасових стилів після анімації
    function finishAnimation(event) {
        if (
            event &&
            event.propertyName !== "transform"
        ) {
            return;
        }

        card.style.removeProperty("transform");

        card.removeEventListener(
            "transitionend",
            finishAnimation
        );

        clearTimeout(fallbackTimer);
    }

    const fallbackTimer = setTimeout(
        finishAnimation,
        500
    );

    card.addEventListener(
        "transitionend",
        finishAnimation
    );
}

// Зміна колонки завдання
function moveTask(taskId, newColumn) {

    const task = tasks.find(task => task.id === taskId);

    if (
        !task ||
        !columns.includes(newColumn) ||
        task.column === newColumn
    ) {
        return;
    }

    // Збереження початкової позиції картки
    const oldCard = findTaskCard(taskId);

    if (!oldCard) {
        return;
    }

    const oldPosition = oldCard.getBoundingClientRect();

    // Оновлення стану об'єкта
    task.column = newColumn;

    // Збереження нового стану
    saveTasks();

    // Повторне відображення дошки
    renderBoard();

    // Отримання картки в новій колонці
    const newCard = findTaskCard(taskId);

    if (newCard) {
        animateTaskMove(newCard, oldPosition);
    }

    console.log(
        `Завдання "${task.title}" переміщено до ${newColumn}`
    );
}

// Обробка перенесення карток між колонками
document.querySelectorAll(".column")
    .forEach(column => {

        // Дозвіл перенесення та підсвічування колонки
        column.addEventListener("dragover", function (event) {

            if (draggedTaskId === null) {
                return;
            }

            event.preventDefault();

            event.dataTransfer.dropEffect = "move";

            clearHighlights();

            column.classList.add("drag-over");
        });

        // Видалення підсвічування після виходу з колонки
        column.addEventListener("dragleave", function (event) {

            if (!column.contains(event.relatedTarget)) {
                column.classList.remove("drag-over");
            }
        });

        // Переміщення картки
        column.addEventListener("drop", function (event) {

            event.preventDefault();

            const taskId =
                event.dataTransfer.getData("text/plain");

            const newColumn = column.dataset.column;

            clearHighlights();

            if (taskId === draggedTaskId) {
                moveTask(taskId, newColumn);
            }

            draggedTaskId = null;

            document.querySelectorAll(".dragging")
                .forEach(card => {
                    card.classList.remove("dragging");
                });
        });
    });

// Додавання нового завдання
document.getElementById("task-form")
    .addEventListener("submit", function (event) {

        event.preventDefault();

        const input = document.getElementById("task-title");
        const title = input.value.trim();

        if (title === "") {
            return;
        }

        const newTask = {
            id: crypto.randomUUID(),
            title: title,
            column: "todo"
        };

        tasks.push(newTask);

        saveTasks();
        renderBoard();

        input.value = "";
        input.focus();
    });

// Початкове відображення дошки
renderBoard();