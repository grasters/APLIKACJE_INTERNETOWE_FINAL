class Todo {
    constructor() {
        this.tasks = this.loadTasks();
        this.term = '';
        this.activeEdit = null;
        this.searchActive = true;
    }

    loadTasks() {
        let saved = localStorage.getItem("tasks");
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.log("Błąd wczytywania danych");
                return [];
            }
        }
        return [];
    }

    saveTasks() {
        localStorage.setItem("tasks", JSON.stringify(this.tasks));
    }

    get filteredTasks() {
        if (this.term.length < 2) return this.tasks;
        return this.tasks.filter(task =>
            task.name.toLowerCase().includes(this.term.toLowerCase())
        );
    }

    highlight(text) {
        if (!this.searchActive || this.term.length < 2) return text;
        const regex = new RegExp(`(${this.term})`, 'gi');
        return text.replace(regex, '<span class="highlight">$1</span>');
    }

    draw() {
        let list = document.getElementById("task-list");
        list.innerHTML = '';

        if (this.filteredTasks.length === 0) {
            let li = document.createElement("li");
            li.textContent = "Brak zadań.";
            li.style.textAlign = "center";
            list.appendChild(li);
            return;
        }

        this.filteredTasks.forEach((task, index) => {
            let li = document.createElement("li");

            let spanName = document.createElement("span");
            spanName.classList.add("task");
            spanName.innerHTML = this.highlight(task.name);

            let spanDate = document.createElement("span");
            spanDate.textContent = task.date;

            let btn = document.createElement("button");
            btn.textContent = "🗑️";
            btn.classList.add("delete-btn");

            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                this.deleteTask(index);
            });

            spanName.addEventListener("click", (e) => {
                e.stopPropagation();
                this.editTask(index, li, spanName);
            });

            li.appendChild(spanName);
            li.appendChild(spanDate);
            li.appendChild(btn);
            list.appendChild(li);
        });
    }

    addTask(name, date) {
        name = name.trim();

        if (name.length < 3 || name.length > 255) {
            alert("Nazwa zadania musi mieć od 3 do 255 znaków.");
            return;
        }

        if (date) {
            let today = new Date();
            today.setHours(0, 0, 0, 0);
            let chosen = new Date(date);
            if (chosen < today) {
                alert("Data musi być dzisiejsza lub przyszła.");
                return;
            }
        }

        this.tasks.push({ id: Date.now(), name: name, date: date });
        this.saveTasks();
        this.draw();

        document.getElementById("new-task").value = "";
        document.getElementById("task-date").value = "";
    }

    deleteTask(index) {
        this.tasks.splice(index, 1);
        this.saveTasks();
        this.draw();
    }

    editTask(index, li, spanName) {
        if (this.activeEdit) return;
        this.activeEdit = li;

        const task = this.tasks[index];

        let nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.classList.add("edit-input");
        nameInput.value = task.name;

        let dateInput = document.createElement("input");
        dateInput.type = "date";
        dateInput.value = task.date || "";

        let saveBtn = document.createElement("button");
        saveBtn.textContent = "💾";
        saveBtn.classList.add("delete-btn");

        li.innerHTML = '';
        li.appendChild(nameInput);
        li.appendChild(dateInput);
        li.appendChild(saveBtn);

        nameInput.focus();

        const saveEdit = () => {
            let newName = nameInput.value.trim();
            let newDate = dateInput.value;

            if (newName.length < 3 || newName.length > 255) {
                alert("Nazwa zadania musi mieć od 3 do 255 znaków.");
                return;
            }

            if (newDate) {
                let today = new Date();
                today.setHours(0, 0, 0, 0);
                let chosen = new Date(newDate);
                if (chosen < today) {
                    alert("Data musi być dzisiejsza lub przyszła.");
                    return;
                }
            }

            this.tasks[index].name = newName;
            this.tasks[index].date = newDate;
            this.saveTasks();
            this.activeEdit = null;
            this.draw();
            document.removeEventListener("click", outsideClick);
        };

        const outsideClick = (e) => {
            if (e.target !== nameInput && e.target !== dateInput && e.target !== saveBtn) {
                saveEdit();
            }
        };

        nameInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") saveEdit();
        });

        dateInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") saveEdit();
        });

        saveBtn.addEventListener("click", saveEdit);
        document.addEventListener("click", outsideClick);
    }

    setSearchTerm(term) {
        this.term = term;
        this.draw();
    }
}

let todo = new Todo();
todo.draw();

document.getElementById("add-task-btn").addEventListener("click", function() {
    let name = document.getElementById("new-task").value;
    let date = document.getElementById("task-date").value;
    todo.addTask(name, date);
});

const searchInput = document.getElementById("search");

searchInput.addEventListener("input", function(e) {
    todo.searchActive = true;
    todo.setSearchTerm(e.target.value);
});

searchInput.addEventListener("keydown", function(e) {
    if (e.key === "Enter") {
        todo.searchActive = false;
        todo.draw();
        searchInput.value = '';
        searchInput.blur();
    }
});

searchInput.addEventListener("blur", function() {
    todo.searchActive = false;
    todo.draw();
    searchInput.value = '';
});
