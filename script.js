
"use strict";

// کلید ذخیره اطلاعات در مرورگر
const STORAGE_KEY = "student_management_data";

// دریافت عناصر صفحه
const studentForm = document.getElementById("studentForm");
const studentTable = document.getElementById("studentTable");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const messageBox = document.getElementById("messageBox");

let students = loadStudents();
let currentSearch = "";

// بارگذاری اطلاعات ذخیره‌شده
function loadStudents() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);
        const parsedData = savedData ? JSON.parse(savedData) : [];

        if (!Array.isArray(parsedData)) {
            return [];
        }

        return parsedData.filter(student =>
            student &&
            Number.isInteger(Number(student.id)) &&
            typeof student.name === "string" &&
            Array.isArray(student.grades) &&
            student.grades.length === 3 &&
            student.grades.every(grade =>
                Number.isFinite(Number(grade)) &&
                Number(grade) >= 0 &&
                Number(grade) <= 20
            )
        ).map(student => {
            const grades = student.grades.map(Number);
            const average = grades.reduce((sum, grade) => sum + grade, 0) / 3;

            return {
                id: Number(student.id),
                name: student.name,
                grades: grades,
                average: average,
                status: average >= 10 ? "قبول" : "مردود"
            };
        });
    } catch (error) {
        console.error("خطا در خواندن اطلاعات:", error);
        return [];
    }
}

// ذخیره اطلاعات در مرورگر
function saveStudents() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
        return true;
    } catch (error) {
        console.error("خطا در ذخیره اطلاعات:", error);
        showMessage("ذخیره اطلاعات انجام نشد. فضای مرورگر را بررسی کنید.", "error");
        return false;
    }
}

// نمایش پیام
function showMessage(message, type = "success") {
    messageBox.textContent = message;
    messageBox.className = "message-box show " +
        (type === "error" ? "error-message" : "success-message");

    window.clearTimeout(showMessage.timer);

    showMessage.timer = window.setTimeout(() => {
        messageBox.className = "message-box";
    }, 3500);
}

// محاسبه معدل
function calculateAverage(grades) {
    const total = grades.reduce((sum, grade) => sum + grade, 0);
    return total / grades.length;
}

// وضعیت دانشجو
function getStatus(average) {
    return average >= 10 ? "قبول" : "مردود";
}

// جلوگیری از اجرای کد HTML واردشده در نام
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}

// نمایش اطلاعات دانشجویان
function displayStudents(data = students) {
    studentTable.innerHTML = "";

    document.getElementById("emptyMessage").classList.toggle(
        "hidden",
        data.length > 0
    );

    if (data.length === 0) {
        document.getElementById("emptyMessage").textContent =
            students.length === 0
                ? "هنوز دانشجویی ثبت نشده است."
                : "دانشجویی با این مشخصات پیدا نشد.";
    }

    data.forEach((student, index) => {
        const statusClass =
            student.status === "قبول" ? "passed" : "failed";

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${escapeHTML(student.name)}</td>
            <td>${student.id}</td>
            <td>${student.grades[0].toFixed(2)}</td>
            <td>${student.grades[1].toFixed(2)}</td>
            <td>${student.grades[2].toFixed(2)}</td>
            <td><strong>${student.average.toFixed(2)}</strong></td>
            <td>
                <span class="status ${statusClass}">
                    ${student.status}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn edit-btn"
                            data-action="edit" data-id="${student.id}">
                        ویرایش
                    </button>
                    <button class="action-btn delete-btn"
                            data-action="delete" data-id="${student.id}">
                        حذف
                    </button>
                </div>
            </td>
        `;

        studentTable.appendChild(row);
    });

    document.getElementById("resultCount").textContent =
        `نمایش ${data.length} دانشجو از ${students.length} دانشجو`;
}

// به‌روزرسانی آمار داشبورد
function updateStatistics() {
    const totalStudents = students.length;

    const totalAverage = students.reduce(
        (sum, student) => sum + student.average, 0
    );

    const classAverage = totalStudents > 0
        ? totalAverage / totalStudents
        : 0;

    const passed = students.filter(
        student => student.status === "قبول"
    ).length;

    const failed = students.filter(
        student => student.status === "مردود"
    ).length;

    document.getElementById("studentCount").textContent =
        totalStudents.toLocaleString("fa-IR");

    document.getElementById("classAverage").textContent =
        classAverage.toFixed(2);

    document.getElementById("passedCount").textContent =
        passed.toLocaleString("fa-IR");

    document.getElementById("failedCount").textContent =
        failed.toLocaleString("fa-IR");
}

// اعمال جستجو و مرتب‌سازی
function refreshTable() {
    let result = [...students];

    if (currentSearch) {
        const search = currentSearch.toLocaleLowerCase();

        result = result.filter(student =>
            student.name.toLocaleLowerCase().includes(search) ||
            String(student.id).includes(currentSearch)
        );
    }

    switch (sortSelect.value) {
        case "ascending":
            result.sort((a, b) => a.average - b.average);
            break;

        case "descending":
            result.sort((a, b) => b.average - a.average);
            break;

        case "name":
            result.sort((a, b) =>
                a.name.localeCompare(b.name, "fa")
            );
            break;

        default:
            result.sort((a, b) => students.indexOf(a) - students.indexOf(b));
    }

    displayStudents(result);
}

// پاک‌کردن فرم
function resetForm() {
    studentForm.reset();
    document.getElementById("editingId").value = "";
    document.getElementById("formTitle").textContent =
        "ثبت دانشجوی جدید";
    document.getElementById("submitButton").textContent =
        "ثبت دانشجو";
    document.getElementById("cancelEditButton").classList.add("hidden");
}

// ثبت یا ویرایش دانشجو
studentForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = document.getElementById("studentName").value.trim();
    const id = Number(document.getElementById("studentId").value);

    const grades = [
        Number(document.getElementById("grade1").value),
        Number(document.getElementById("grade2").value),
        Number(document.getElementById("grade3").value)
    ];

    const editingId = document.getElementById("editingId").value;

    if (!name || !Number.isInteger(id) || id <= 0) {
        showMessage("نام و شماره دانشجویی معتبر وارد کنید.", "error");
        return;
    }

    if (grades.some(grade =>
        !Number.isFinite(grade) || grade < 0 || grade > 20
    )) {
        showMessage("تمام نمرات باید بین صفر تا بیست باشند.", "error");
        return;
    }

    const duplicate = students.some(student =>
        student.id === id && String(student.id) !== editingId
    );

    if (duplicate) {
        showMessage("این شماره دانشجویی قبلاً ثبت شده است.", "error");
        return;
    }

    const average = calculateAverage(grades);

    const student = {
        id,
        name,
        grades,
        average,
        status: getStatus(average)
    };

    if (editingId) {
        const index = students.findIndex(
            item => String(item.id) === editingId
        );

        if (index === -1) {
            showMessage("دانشجو برای ویرایش پیدا نشد.", "error");
            return;
        }

        students[index] = student;
        showMessage("اطلاعات دانشجو با موفقیت ویرایش شد.");
    } else {
        students.push(student);
        showMessage("دانشجو با موفقیت ثبت شد.");
    }

    if (!saveStudents()) {
        return;
    }

    resetForm();
    updateStatistics();
    refreshTable();
});

// ویرایش و حذف از طریق دکمه‌های جدول
studentTable.addEventListener("click", function(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = Number(button.dataset.id);
    const action = button.dataset.action;

    const student = students.find(item => item.id === id);

    if (!student) {
        showMessage("دانشجو پیدا نشد.", "error");
        return;
    }

    if (action === "edit") {
        document.getElementById("studentName").value = student.name;
        document.getElementById("studentId").value = student.id;
        document.getElementById("grade1").value = student.grades[0];
        document.getElementById("grade2").value = student.grades[1];
        document.getElementById("grade3").value = student.grades[2];

        document.getElementById("editingId").value = String(student.id);
        document.getElementById("formTitle").textContent =
            "ویرایش اطلاعات دانشجو";
        document.getElementById("submitButton").textContent =
            "ذخیره تغییرات";
        document.getElementById("cancelEditButton").classList.remove("hidden");

        document.getElementById("formSection").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    if (action === "delete") {
        const confirmed = confirm(
            `آیا از حذف دانشجوی ${student.name} مطمئن هستید؟`
        );

        if (!confirmed) return;

        students = students.filter(item => item.id !== id);

        if (!saveStudents()) return;

        updateStatistics();
        refreshTable();
        showMessage("دانشجو با موفقیت حذف شد.");
    }
});

// لغو ویرایش
document.getElementById("cancelEditButton").addEventListener(
    "click", resetForm
);

// جستجو
function performSearch() {
    currentSearch = searchInput.value.trim();
    refreshTable();
}

document.getElementById("searchButton").addEventListener(
    "click", performSearch
);

searchInput.addEventListener("input", performSearch);

// مرتب‌سازی
sortSelect.addEventListener("change", refreshTable);

// نمایش همه
document.getElementById("showAllButton").addEventListener(
    "click", function() {
        searchInput.value = "";
        currentSearch = "";
        sortSelect.value = "default";
        refreshTable();
    }
);

// حذف همه اطلاعات
document.getElementById("clearAllButton").addEventListener(
    "click", function() {
        if (students.length === 0) {
            showMessage("اطلاعاتی برای حذف وجود ندارد.", "error");
            return;
        }

        const confirmed = confirm(
            "آیا مطمئن هستید که می‌خواهید تمام اطلاعات دانشجویان حذف شود؟"
        );

        if (!confirmed) return;

        const oldStudents = students;
        students = [];

        if (!saveStudents()) {
            students = oldStudents;
            return;
        }

        resetForm();
        searchInput.value = "";
        currentSearch = "";
        sortSelect.value = "default";

        updateStatistics();
        refreshTable();
        showMessage("تمام اطلاعات دانشجویان حذف شد.");
    }
);

// خروجی CSV
document.getElementById("exportButton").addEventListener(
    "click", function() {
        if (students.length === 0) {
            showMessage("دانشجویی برای دریافت خروجی وجود ندارد.", "error");
            return;
        }

        const headers = [
            "Student Name",
            "Student ID",
            "Course 1",
            "Course 2",
            "Course 3",
            "Average",
            "Status"
        ];

        const rows = students.map(student => [
            student.name,
            student.id,
            ...student.grades,
            student.average.toFixed(2),
            student.status
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(value =>
                `"${String(value).replace(/"/g, '""')}"`
            ).join(","))
            .join("\r\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "students-report.csv";
        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
        showMessage("فایل گزارش دانشجویان دریافت شد.");
    }
);

// نمایش تاریخ امروز
document.getElementById("todayDate").textContent =
    new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "full"
    }).format(new Date());

// اجرای اولیه برنامه
updateStatistics();
refreshTable();
