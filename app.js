
/* ==========================================================
   DIGITAL BOOK READER
   BIDYUTSCREATIONS
   Create • Inspire • Grow
   English | Assamese | Hindi
========================================================== */


/* ===================== 1. APPLICATION SETTINGS ===================== */

const STORAGE_KEY = "bidyutDigitalBookReader";
const HISTORY_KEY = "bidyutDigitalBookHistory";
const SETTINGS_KEY = "bidyutDigitalBookSettings";

const DB_NAME = "BIDYUTSCREATIONS_BOOK_LIBRARY";
const DB_VERSION = 1;

let books = [];
let readingHistory = [];

let settings = {
    theme: "light",
    fontSize: 19,
    fontFamily: "serif",
    language: "en"
};

let currentBook = null;
let currentFile = null;

let currentTextPages = [];
let currentTextPage = 0;

let currentPDF = null;
let currentPDFPage = 1;

let currentEPUB = null;
let currentEPUBRendition = null;
let currentEPUBLocation = null;

let db = null;

const $ = id => document.getElementById(id);


/* ===================== 2. DOM ELEMENTS ===================== */

const elements = {
    bookshelf: $("bookshelf"),
    totalBooks: $("totalBooks"),
    readingBooks: $("readingBooks"),
    completedBooks: $("completedBooks"),
    favouriteBooks: $("favouriteBooks"),

    bookFileInput: $("bookFileInput"),
    importBookButton: $("importBookButton"),
    emptyImportButton: $("emptyImportButton"),

    bookSearch: $("bookSearch"),
    categoryFilter: $("categoryFilter"),
    sortBooks: $("sortBooks"),

    currentBookTitle: $("currentBookTitle"),
    currentBookAuthor: $("currentBookAuthor"),

    readerSection: $("readerSection"),
    readingArea: $("readingArea"),

    textReader: $("textReader"),
    epubReader: $("epubReader"),
    pdfReader: $("pdfReader"),
    pdfCanvas: $("pdfCanvas"),

    pageIndicator: $("pageIndicator"),
    readingProgressBar: $("readingProgressBar"),
    readingProgressText: $("readingProgressText"),

    historyList: $("historyList"),
    favouritesList: $("favouritesList"),

    bookDetailsModal: $("bookDetailsModal"),
    bookDetailsForm: $("bookDetailsForm"),

    contentsModal: $("contentsModal"),
    contentsList: $("contentsList"),

    notesModal: $("notesModal"),
    bookNotes: $("bookNotes")
};


/* ===================== 3. DATABASE ===================== */

function openDatabase() {

    return new Promise((resolve, reject) => {

        if (!window.indexedDB) {
            reject(new Error("IndexedDB is not supported."));
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = event => {

            const database = event.target.result;

            if (!database.objectStoreNames.contains("bookFiles")) {
                database.createObjectStore("bookFiles", {
                    keyPath: "id"
                });
            }

        };

        request.onsuccess = event => {
            resolve(event.target.result);
        };

        request.onerror = () => {
            reject(request.error);
        };

    });

}


function saveBookFile(id, file) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction("bookFiles", "readwrite");

        transaction.objectStore("bookFiles").put({
            id,
            file
        });

        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);

    });

}


function getBookFile(id) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction("bookFiles", "readonly");

        const request = transaction
            .objectStore("bookFiles")
            .get(id);

        request.onsuccess = () => {
            resolve(request.result ? request.result.file : null);
        };

        request.onerror = () => reject(request.error);

    });

}


function deleteBookFile(id) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction("bookFiles", "readwrite");

        transaction.objectStore("bookFiles").delete(id);

        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);

    });

}


/* ===================== 4. LOCAL STORAGE ===================== */

function loadStoredData() {

    try {
        books = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        books = [];
    }

    try {
        readingHistory = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
        readingHistory = [];
    }

    try {

        const savedSettings = JSON.parse(
            localStorage.getItem(SETTINGS_KEY)
        );

        if (savedSettings) {
            settings = { ...settings, ...savedSettings };
        }

    } catch {
        console.warn("Could not load settings.");
    }

    // Correct older category values without deleting existing books.
    books.forEach(book => {

        if (book.category === "nonfiction") {
            book.category = "non-fiction";
        }

        if (book.category === "inspiration") {
            book.category = "other";
        }

        if (!book.category) {
            book.category = "other";
        }

        if (typeof book.favourite !== "boolean") {
            book.favourite = false;
        }

        if (typeof book.progress !== "number") {
            book.progress = 0;
        }

    });

    saveBooks();

}


function saveBooks() {

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    } catch (error) {
        console.error("Could not save books:", error);
        showMessage("Could not save book information. Browser storage may be full.");
    }

}


function saveHistory() {

    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(readingHistory));
    } catch (error) {
        console.error("Could not save history:", error);
    }

}


function saveSettings() {

    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
        console.error("Could not save settings:", error);
    }

}


/* ===================== 5. UTILITY FUNCTIONS ===================== */

function createId() {

    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);

}


function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[character];

    });

}


function getFileExtension(filename) {
    return filename.split(".").pop().toLowerCase();
}


function getBookType(filename) {

    const extension = getFileExtension(filename);

    if (extension === "txt") return "TXT";
    if (extension === "epub") return "EPUB";
    if (extension === "pdf") return "PDF";

    return null;

}


function getBookIcon(type) {

    const icons = {
        TXT: "📄",
        EPUB: "📘",
        PDF: "📕"
    };

    return icons[type] || "📚";

}


function showMessage(message) {
    alert(message);
}


function formatDate(timestamp) {

    if (!timestamp) return "Not available";

    return new Date(timestamp).toLocaleDateString();

}


/* ===================== 6. INITIALISATION ===================== */

async function initialiseApp() {

    try {

        db = await openDatabase();

    } catch (error) {

        console.error("Database error:", error);

        showMessage(
            "Browser storage could not be opened. Please try another browser or check its storage settings."
        );

        return;

    }

    loadStoredData();

    setupNavigation();
    setupImport();
    setupLibraryControls();
    setupReaderControls();
    setupModals();

    applySettings();

    renderLibrary();
    renderHistory();
    renderFavourites();

    $("currentYear").textContent = new Date().getFullYear();

    console.log("Digital Book Reader initialised.");

}


/* ===================== 7. NAVIGATION ===================== */

function showSection(sectionId) {

    document.querySelectorAll(".app-section").forEach(section => {

        section.classList.toggle(
            "active",
            section.id === sectionId
        );

    });

    document.querySelectorAll(".nav-button").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.section === sectionId
        );

    });

}


function setupNavigation() {

    document.querySelectorAll(".nav-button").forEach(button => {

        button.addEventListener("click", () => {

            showSection(button.dataset.section);

            if (button.dataset.section === "historySection") {
                renderHistory();
            }

            if (button.dataset.section === "favouritesSection") {
                renderFavourites();
            }

        });

    });

    $("backToLibrary").addEventListener("click", () => {
        showSection("librarySection");
    });

}


/* ===================== 8. BOOK IMPORT ===================== */

function setupImport() {

    elements.importBookButton.addEventListener("click", () => {
        elements.bookFileInput.click();
    });

    elements.emptyImportButton.addEventListener("click", () => {
        elements.bookFileInput.click();
    });

    elements.bookFileInput.addEventListener("change", async event => {

        const selectedFiles = Array.from(event.target.files || []);

        if (!selectedFiles.length) return;

        let importedCount = 0;

        for (const file of selectedFiles) {

            const type = getBookType(file.name);

            if (!type) {
                showMessage(
                    `Unsupported file: ${file.name}\n\nPlease select TXT, EPUB or PDF.`
                );
                continue;
            }

            try {

                const id = createId();

                await saveBookFile(id, file);

                const title = file.name.replace(/\.[^/.]+$/, "");

                books.push({
                    id,
                    title,
                    author: "",
                    description: "",
                    category: "other",
                    type,
                    fileName: file.name,
                    addedAt: Date.now(),
                    progress: 0,
                    lastPosition: type === "PDF" ? 1 : 0,
                    bookmark: null,
                    notes: "",
                    favourite: false,
                    completed: false
                });

                importedCount++;

            } catch (error) {

                console.error("Import failed:", error);

                showMessage(`Could not import ${file.name}.`);

            }

        }

        saveBooks();
        renderLibrary();

        event.target.value = "";

        if (importedCount > 0) {
            showMessage(`${importedCount} book(s) imported successfully.`);
        }

    });

}


/* ===================== 9. LIBRARY CONTROLS ===================== */

function setupLibraryControls() {

    elements.bookSearch.addEventListener("input", renderLibrary);

    elements.categoryFilter.addEventListener("change", renderLibrary);

    elements.sortBooks.addEventListener("change", renderLibrary);

}


/* ===================== 10. RENDER LIBRARY ===================== */

function renderLibrary() {

    const search = elements.bookSearch.value.toLowerCase().trim();
    const category = elements.categoryFilter.value;
    const sort = elements.sortBooks.value;

    let filteredBooks = books.filter(book => {

        const title = (book.title || "").toLowerCase();
        const author = (book.author || "").toLowerCase();

        const matchesSearch =
            title.includes(search) || author.includes(search);

        const matchesCategory =
            category === "all" || book.category === category;

        return matchesSearch && matchesCategory;

    });

    if (sort === "title") {

        filteredBooks.sort((a, b) =>
            (a.title || "").localeCompare(b.title || "")
        );

    } else if (sort === "author") {

        filteredBooks.sort((a, b) =>
            (a.author || "").localeCompare(b.author || "")
        );

    } else if (sort === "progress") {

        filteredBooks.sort((a, b) =>
            (b.progress || 0) - (a.progress || 0)
        );

    } else {

        filteredBooks.sort((a, b) =>
            (b.addedAt || 0) - (a.addedAt || 0)
        );

    }

    elements.totalBooks.textContent = books.length;

    elements.readingBooks.textContent = books.filter(book =>
        book.progress > 0 && !book.completed
    ).length;

    elements.completedBooks.textContent = books.filter(book =>
        book.completed
    ).length;

    elements.favouriteBooks.textContent = books.filter(book =>
        book.favourite
    ).length;


    if (!filteredBooks.length) {

        elements.bookshelf.innerHTML = `
            <div class="empty-library">
                <div class="empty-icon">📚</div>
                <h3>${books.length ? "No matching books found" : "Your bookshelf is empty"}</h3>
                <p>${books.length ? "Try another search or category." : "Add your first book and start reading."}</p>
                ${books.length ? "" : `
                    <button class="primary-button" id="emptyImportButtonAgain" type="button">
                        Import Your First Book
                    </button>
                `}
            </div>
        `;

        const emptyButton = $("emptyImportButtonAgain");

        if (emptyButton) {
            emptyButton.addEventListener("click", () => {
                elements.bookFileInput.click();
            });
        }

        return;

    }


    elements.bookshelf.innerHTML = filteredBooks.map(book => `

        <article class="book-card">

            <div class="book-cover">
                ${getBookIcon(book.type)}
            </div>

            <div class="book-card-content">

                <span class="book-category">
                    ${escapeHTML(book.type)} · ${escapeHTML(book.category)}
                </span>

                <h3>${escapeHTML(book.title)}</h3>

                <p class="book-author">
                    ${escapeHTML(book.author || "Unknown Author")}
                </p>

                <div class="book-progress">
                    <div class="book-progress-fill"
                        style="width:${Math.min(100, Math.max(0, book.progress || 0))}%">
                    </div>
                </div>

                <small>${Math.round(book.progress || 0)}% completed</small>

                <div class="book-card-actions">

                    <button class="primary-button"
                        data-action="read" data-id="${escapeHTML(book.id)}">
                        Read
                    </button>

                    <button class="secondary-button"
                        data-action="edit" data-id="${escapeHTML(book.id)}">
                        Edit
                    </button>

                    <button class="secondary-button"
                        data-action="favourite" data-id="${escapeHTML(book.id)}">
                        ${book.favourite ? "❤️" : "🤍"}
                    </button>

                    <button class="secondary-button"
                        data-action="delete" data-id="${escapeHTML(book.id)}">
                        🗑️
                    </button>

                </div>

            </div>

        </article>

    `).join("");

    elements.bookshelf.querySelectorAll("[data-action]").forEach(button => {

        button.addEventListener("click", () => {

            const id = button.dataset.id;
            const action = button.dataset.action;

            if (action === "read") openBook(id);
            if (action === "edit") editBook(id);
            if (action === "favourite") toggleFavourite(id);
            if (action === "delete") deleteBook(id);

        });

    });

}


/* ===================== 11. EDIT BOOK DETAILS ===================== */

function editBook(id) {

    const book = books.find(item => item.id === id);

    if (!book) return;

    $("editingBookId").value = book.id;
    $("bookTitle").value = book.title || "";
    $("bookAuthor").value = book.author || "";
    $("bookCategory").value = book.category || "other";
    $("bookDescription").value = book.description || "";

    elements.bookDetailsModal.classList.remove("hidden");

}


function setupBookDetailsForm() {

    elements.bookDetailsForm.addEventListener("submit", event => {

        event.preventDefault();

        const id = $("editingBookId").value;
        const book = books.find(item => item.id === id);

        if (!book) return;

        book.title = $("bookTitle").value.trim();
        book.author = $("bookAuthor").value.trim();
        book.category = $("bookCategory").value;
        book.description = $("bookDescription").value.trim();

        saveBooks();
        renderLibrary();
        renderHistory();
        renderFavourites();

        if (currentBook && currentBook.id === id) {
            elements.currentBookTitle.textContent = book.title;
            elements.currentBookAuthor.textContent =
                book.author || "Unknown Author";
        }

        closeModal("bookDetailsModal");

    });

}


/* ===================== 12. DELETE BOOK ===================== */

async function deleteBook(id) {

    const book = books.find(item => item.id === id);

    if (!book) return;

    if (!confirm(`Delete "${book.title}" from your library?`)) {
        return;
    }

    try {

        await deleteBookFile(id);

        books = books.filter(item => item.id !== id);

        readingHistory = readingHistory.filter(item => item.id !== id);

        if (currentBook && currentBook.id === id) {
            closeCurrentBook();
            showSection("librarySection");
        }

        saveBooks();
        saveHistory();

        renderLibrary();
        renderHistory();
        renderFavourites();

    } catch (error) {

        console.error(error);

        showMessage("Could not delete the book.");

    }

}


/* ===================== 13. FAVOURITES ===================== */

function toggleFavourite(id) {

    const book = books.find(item => item.id === id);

    if (!book) return;

    book.favourite = !book.favourite;

    saveBooks();

    renderLibrary();
    renderFavourites();

    if (currentBook && currentBook.id === id) {
        updateFavouriteButton();
    }

}


function updateFavouriteButton() {

    if (!currentBook) return;

    $("favouriteButton").textContent =
        currentBook.favourite ? "❤️" : "🤍";

}


function renderFavourites() {

    const favourites = books.filter(book => book.favourite);

    if (!favourites.length) {

        elements.favouritesList.innerHTML = `
            <div class="empty-message">
                No favourite books added yet.
            </div>
        `;

        return;

    }

    elements.favouritesList.innerHTML = favourites.map(book => `

        <article class="book-card">

            <div class="book-cover">
                ${getBookIcon(book.type)}
            </div>

            <div class="book-card-content">

                <h3>${escapeHTML(book.title)}</h3>

                <p class="book-author">
                    ${escapeHTML(book.author || "Unknown Author")}
                </p>

                <button class="primary-button"
                    data-open-book="${escapeHTML(book.id)}">
                    Read Book
                </button>

            </div>

        </article>

    `).join("");

    elements.favouritesList.querySelectorAll("[data-open-book]").forEach(button => {

        button.addEventListener("click", () => {
            openBook(button.dataset.openBook);
        });

    });

}


/* ===================== 14. OPEN BOOK ===================== */

async function openBook(id) {

    const book = books.find(item => item.id === id);

    if (!book) return;

    try {

        const file = await getBookFile(id);

        if (!file) {

            showMessage(
                "The original book file could not be found. Please import it again."
            );

            return;

        }

        closeCurrentBook();

        currentBook = book;
        currentFile = file;

        elements.currentBookTitle.textContent = book.title;
        elements.currentBookAuthor.textContent =
            book.author || "Unknown Author";

        updateFavouriteButton();

        showSection("readerSection");

        addToHistory(book);

        resetReaderProgress();

        if (book.type === "TXT") {
            await loadTXT(file);
        } else if (book.type === "PDF") {
            await loadPDF(file);
        } else if (book.type === "EPUB") {
            await loadEPUB(file);
        }

    } catch (error) {

        console.error("Book opening error:", error);

        closeCurrentBook();

        showMessage(
            "Could not open this book. Please check the file and try again."
        );

    }

}


function resetReaderProgress() {

    elements.readingProgressBar.style.width = "0%";
    elements.readingProgressText.textContent = "0% completed";
    elements.pageIndicator.textContent = "Loading book...";

}


/* ===================== 15. CLOSE CURRENT BOOK ===================== */

function closeCurrentBook() {

    if (currentEPUBRendition) {

        try {
            currentEPUBRendition.destroy();
        } catch (error) {
            console.warn(error);
        }

    }

    if (currentEPUB) {

        try {
            currentEPUB.destroy();
        } catch (error) {
            console.warn(error);
        }

    }

    currentBook = null;
    currentFile = null;

    currentTextPages = [];
    currentTextPage = 0;

    currentPDF = null;
    currentPDFPage = 1;

    currentEPUB = null;
    currentEPUBRendition = null;
    currentEPUBLocation = null;

    elements.textReader.classList.remove("hidden");
    elements.epubReader.classList.add("hidden");
    elements.pdfReader.classList.add("hidden");

    elements.textReader.innerHTML = `
        <div class="reader-placeholder">
            <span>📖</span>
            <h3>Your reading space</h3>
            <p>Choose a book from your library to begin reading.</p>
        </div>
    `;

    elements.epubReader.innerHTML = "";

    elements.readingProgressBar.style.width = "0%";
    elements.readingProgressText.textContent = "0% completed";
    elements.pageIndicator.textContent = "Page 0 / 0";

}


/* ===================== 16. TEXT FILE READER ===================== */

async function loadTXT(file) {

    elements.textReader.classList.remove("hidden");
    elements.epubReader.classList.add("hidden");
    elements.pdfReader.classList.add("hidden");

    const text = await file.text();

    if (!text.trim()) {

        elements.textReader.textContent = "This text file is empty.";

        return;

    }

    currentTextPages = splitTextIntoPages(text);

    const savedPage = Number(currentBook.lastPosition || 0);

    currentTextPage = Math.min(
        Math.max(0, savedPage),
        currentTextPages.length - 1
    );

    applyReadingTheme();
    renderTXTPage();

}


function splitTextIntoPages(text) {

    const paragraphs = text.split(/\n\s*\n/);

    const pages = [];

    let page = "";
    const maxLength = 3500;

    paragraphs.forEach(paragraph => {

        let content = paragraph.trim();

        if (!content) return;

        // Split very long paragraphs so a single paragraph
        // cannot create an excessively large reading page.
        while (content.length > maxLength) {

            if (page) {
                pages.push(page);
                page = "";
            }

            pages.push(content.slice(0, maxLength));
            content = content.slice(maxLength);

        }

        if (page.length + content.length > maxLength && page) {

            pages.push(page);
            page = "";

        }

        page += (page ? "\n\n" : "") + content;

    });

    if (page) {
        pages.push(page);
    }

    return pages.length ? pages : [text];

}


function renderTXTPage() {

    if (!currentBook || !currentTextPages.length) return;

    const text = currentTextPages[currentTextPage];

    elements.textReader.textContent = text;

    elements.pageIndicator.textContent =
        `Page ${currentTextPage + 1} / ${currentTextPages.length}`;

    const progress = Math.round(
        ((currentTextPage + 1) / currentTextPages.length) * 100
    );

    updateProgress(progress);
    saveCurrentPosition(currentTextPage);

}


/* ===================== 17. PDF READER ===================== */

async function loadPDF(file) {

    if (!window.pdfjsLib) {
        throw new Error("PDF.js library is not available.");
    }

    elements.textReader.classList.add("hidden");
    elements.epubReader.classList.add("hidden");
    elements.pdfReader.classList.remove("hidden");

    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

    const data = await file.arrayBuffer();

    const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(data)
    });

    currentPDF = await loadingTask.promise;

    currentPDFPage = Math.min(
        Math.max(1, Number(currentBook.lastPosition || 1)),
        currentPDF.numPages
    );

    await renderPDFPage();

}


async function renderPDFPage() {

    if (!currentPDF) return;

    const page = await currentPDF.getPage(currentPDFPage);

    const canvas = elements.pdfCanvas;
    const context = canvas.getContext("2d");

    const viewport = page.getViewport({ scale: 1.5 });

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({
        canvasContext: context,
        viewport
    }).promise;

    elements.pageIndicator.textContent =
        `Page ${currentPDFPage} / ${currentPDF.numPages}`;

    const progress = Math.round(
        (currentPDFPage / currentPDF.numPages) * 100
    );

    updateProgress(progress);
    saveCurrentPosition(currentPDFPage);

}


/* ===================== 18. EPUB READER ===================== */

async function loadEPUB(file) {

    if (!window.ePub) {
        throw new Error("EPUB.js library is not available.");
    }

    elements.textReader.classList.add("hidden");
    elements.pdfReader.classList.add("hidden");
    elements.epubReader.classList.remove("hidden");

    elements.epubReader.innerHTML = "";

    const data = await file.arrayBuffer();

    currentEPUB = ePub(data);

    currentEPUBRendition = currentEPUB.renderTo("epubReader", {
        width: "100%",
        height: "600px",
        spread: "none",
        flow: "paginated"
    });

    applyEPUBTheme();

    currentEPUBRendition.on("relocated", location => {

        if (!currentBook || !location || !location.start) return;

        currentEPUBLocation = location;

        const percentage = location.start.percentage || 0;
        const progress = Math.round(percentage * 100);

        elements.pageIndicator.textContent =
            `${progress}% completed`;

        updateProgress(progress);

        // Save the actual EPUB CFI location for reopening.
        if (location.start.cfi) {
            currentBook.lastPosition = location.start.cfi;
            saveBooks();
        }

    });

    const savedPosition = currentBook.lastPosition;

    if (typeof savedPosition === "string" && savedPosition.startsWith("epubcfi(")) {
        await currentEPUBRendition.display(savedPosition);
    } else {
        await currentEPUBRendition.display();
    }

}


/* ===================== 19. EPUB THEME ===================== */

function applyEPUBTheme() {

    if (!currentEPUBRendition) return;

    const themes = currentEPUBRendition.themes;

    if (!themes) return;

    let background = "#ffffff";
    let color = "#26332c";

    if (settings.theme === "sepia") {
        background = "#f4ecd8";
        color = "#514331";
    }

    if (settings.theme === "dark") {
        background = "#20252b";
        color = "#e8e8e8";
    }

    themes.default({

        body: {
            "background": background + " !important",
            "color": color + " !important",
            "font-size": settings.fontSize + "px !important",
            "line-height": "1.8 !important",
            "font-family": settings.fontFamily === "serif"
                ? "Georgia, serif !important"
                : "Arial, sans-serif !important"
        }

    });

}


/* ===================== 20. READER NAVIGATION ===================== */

async function nextPage() {

    if (!currentBook) return;

    if (currentBook.type === "TXT") {

        if (currentTextPage < currentTextPages.length - 1) {
            currentTextPage++;
            renderTXTPage();
        }

    } else if (currentBook.type === "PDF") {

        if (currentPDFPage < currentPDF.numPages) {
            currentPDFPage++;
            await renderPDFPage();
        }

    } else if (currentBook.type === "EPUB") {

        await currentEPUBRendition?.next();

    }

}


async function previousPage() {

    if (!currentBook) return;

    if (currentBook.type === "TXT") {

        if (currentTextPage > 0) {
            currentTextPage--;
            renderTXTPage();
        }

    } else if (currentBook.type === "PDF") {

        if (currentPDFPage > 1) {
            currentPDFPage--;
            await renderPDFPage();
        }

    } else if (currentBook.type === "EPUB") {

        await currentEPUBRendition?.prev();

    }

}


/* ===================== 21. READING PROGRESS ===================== */

function updateProgress(progress) {

    if (!currentBook) return;

    progress = Math.min(100, Math.max(0, progress));

    currentBook.progress = progress;
    currentBook.completed = progress >= 100;

    elements.readingProgressBar.style.width = progress + "%";

    elements.readingProgressText.textContent =
        progress + "% completed";

    saveBooks();
    renderLibrary();

}


function saveCurrentPosition(position) {

    if (!currentBook) return;

    currentBook.lastPosition = position;

    saveBooks();

}


/* ===================== 22. BOOKMARKS ===================== */

function saveBookmark() {

    if (!currentBook) {
        showMessage("Please open a book first.");
        return;
    }

    if (currentBook.type === "EPUB") {

        if (!currentEPUBLocation || !currentEPUBLocation.start.cfi) {
            showMessage("The EPUB reading position is not ready yet.");
            return;
        }

        currentBook.bookmark = {
            type: "EPUB",
            position: currentEPUBLocation.start.cfi
        };

    } else if (currentBook.type === "PDF") {

        currentBook.bookmark = {
            type: "PDF",
            position: currentPDFPage
        };

    } else {

        currentBook.bookmark = {
            type: "TXT",
            position: currentTextPage
        };

    }

    saveBooks();

    showMessage("Bookmark saved successfully.");

}


async function openBookmark() {

    if (!currentBook || !currentBook.bookmark) {
        showMessage("No bookmark has been saved for this book.");
        return;
    }

    const bookmark = currentBook.bookmark;

    if (bookmark.type === "TXT") {

        currentTextPage = Math.min(
            Math.max(0, Number(bookmark.position)),
            currentTextPages.length - 1
        );

        renderTXTPage();

    } else if (bookmark.type === "PDF") {

        currentPDFPage = Math.min(
            Math.max(1, Number(bookmark.position)),
            currentPDF.numPages
        );

        await renderPDFPage();

    } else if (bookmark.type === "EPUB") {

        await currentEPUBRendition.display(bookmark.position);

    }

}


/* ===================== 23. READING HISTORY ===================== */

function addToHistory(book) {

    readingHistory = readingHistory.filter(item => item.id !== book.id);

    readingHistory.unshift({
        id: book.id,
        title: book.title,
        openedAt: Date.now()
    });

    readingHistory = readingHistory.slice(0, 50);

    saveHistory();
    renderHistory();

}


function renderHistory() {

    if (!readingHistory.length) {

        elements.historyList.innerHTML = `
            <div class="empty-message">
                No reading history yet.
            </div>
        `;

        return;

    }

    elements.historyList.innerHTML = readingHistory.map(item => {

        const book = books.find(book => book.id === item.id);

        if (!book) return "";

        return `

            <div class="list-item">

                <div>
                    <h3>${escapeHTML(book.title)}</h3>
                    <p>Last opened: ${formatDate(item.openedAt)}</p>
                </div>

                <button class="primary-button"
                    data-history-open="${escapeHTML(book.id)}">
                    Continue Reading
                </button>

            </div>

        `;

    }).join("");

    elements.historyList.querySelectorAll("[data-history-open]").forEach(button => {

        button.addEventListener("click", () => {
            openBook(button.dataset.historyOpen);
        });

    });

}


function clearHistory() {

    if (!confirm("Clear your reading history?")) return;

    readingHistory = [];

    saveHistory();
    renderHistory();

}


/* ===================== 24. READING NOTES ===================== */

function openNotes() {

    if (!currentBook) {
        showMessage("Please open a book first.");
        return;
    }

    elements.bookNotes.value = currentBook.notes || "";

    elements.notesModal.classList.remove("hidden");

}


function saveNotes() {

    if (!currentBook) return;

    currentBook.notes = elements.bookNotes.value;

    saveBooks();

    closeModal("notesModal");

    showMessage("Your reading notes have been saved.");

}


/* ===================== 25. TABLE OF CONTENTS ===================== */

async function openContents() {

    if (!currentBook) {
        showMessage("Please open a book first.");
        return;
    }

    elements.contentsModal.classList.remove("hidden");

    if (currentBook.type !== "EPUB" || !currentEPUB) {

        elements.contentsList.innerHTML = `
            <p>Table of Contents is currently available for EPUB books.</p>
        `;

        return;

    }

    elements.contentsList.innerHTML = "<p>Loading contents...</p>";

    try {

        const navigation = await currentEPUB.loaded.navigation;
        const contents = navigation.toc || [];

        if (!contents.length) {

            elements.contentsList.innerHTML =
                "<p>No table of contents found in this book.</p>";

            return;

        }

        elements.contentsList.innerHTML = contents.map(item => `

            <div class="list-item">

                <div>
                    <h3>${escapeHTML(item.label)}</h3>
                </div>

                <button class="secondary-button"
                    data-epub-href="${escapeHTML(item.href)}">
                    Open
                </button>

            </div>

        `).join("");

        elements.contentsList.querySelectorAll("[data-epub-href]").forEach(button => {

            button.addEventListener("click", async () => {

                if (!currentEPUBRendition) return;

                await currentEPUBRendition.display(button.dataset.epubHref);

                closeModal("contentsModal");

            });

        });

    } catch (error) {

        console.error(error);

        elements.contentsList.innerHTML =
            "<p>Could not load the table of contents.</p>";

    }

}


/* ===================== 26. READER CONTROLS ===================== */

function setupReaderControls() {

    $("nextPage").addEventListener("click", nextPage);

    $("previousPage").addEventListener("click", previousPage);

    $("bookmarkButton").addEventListener("click", saveBookmark);

    $("savePositionButton").addEventListener("click", () => {

        if (!currentBook) {
            showMessage("Please open a book first.");
            return;
        }

        saveBooks();
        showMessage("Reading position saved.");

    });

    $("favouriteButton").addEventListener("click", () => {

        if (currentBook) {
            toggleFavourite(currentBook.id);
        }

    });

    $("openNotesButton").addEventListener("click", openNotes);

    $("saveNotesButton").addEventListener("click", saveNotes);

    $("openContentsButton").addEventListener("click", openContents);

    $("increaseFont").addEventListener("click", () => {

        settings.fontSize = Math.min(36, settings.fontSize + 1);

        applySettings();

    });

    $("decreaseFont").addEventListener("click", () => {

        settings.fontSize = Math.max(12, settings.fontSize - 1);

        applySettings();

    });

    $("readingTheme").addEventListener("change", event => {

        settings.theme = event.target.value;

        applySettings();

    });

    $("fontFamily").addEventListener("change", event => {

        settings.fontFamily = event.target.value;

        applySettings();

    });

    $("clearHistoryButton").addEventListener("click", clearHistory);

}


/* ===================== 27. READING SETTINGS ===================== */

function applyReadingTheme() {

    const area = elements.readingArea;

    area.classList.remove(
        "light-theme",
        "sepia-theme",
        "dark-theme"
    );

    area.classList.add(settings.theme + "-theme");

    elements.textReader.style.fontSize =
        settings.fontSize + "px";

    elements.textReader.style.fontFamily =
        settings.fontFamily === "serif"
            ? 'Georgia, "Noto Serif", serif'
            : 'Arial, "Noto Sans", sans-serif';

    applyEPUBTheme();

}


function applySettings() {

    if (!["light", "sepia", "dark"].includes(settings.theme)) {
        settings.theme = "light";
    }

    if (!["serif", "sans-serif"].includes(settings.fontFamily)) {
        settings.fontFamily = "serif";
    }

    if (!["en", "as", "hi"].includes(settings.language)) {
        settings.language = "en";
    }

    settings.fontSize = Math.min(
        36,
        Math.max(12, Number(settings.fontSize) || 19)
    );

    document.body.classList.toggle(
        "dark-mode",
        settings.theme === "dark"
    );

    $("themeToggle").textContent =
        settings.theme === "dark" ? "☀️" : "🌙";

    $("readingTheme").value = settings.theme;
    $("fontFamily").value = settings.fontFamily;
    $("interfaceLanguage").value = settings.language;

    applyReadingTheme();

    saveSettings();

}


/* ===================== 28. THEME TOGGLE ===================== */

function setupThemeToggle() {

    $("themeToggle").addEventListener("click", () => {

        settings.theme =
            settings.theme === "dark" ? "light" : "dark";

        applySettings();

    });

}


/* ===================== 29. LANGUAGE PREFERENCE ===================== */

function setupLanguageControl() {

    $("interfaceLanguage").addEventListener("change", event => {

        settings.language = event.target.value;

        saveSettings();

        showMessage(
            "Your language preference has been saved. Full interface translations are not yet implemented."
        );

    });

}


/* ===================== 30. MODALS ===================== */

function closeModal(id) {

    const modal = $(id);

    if (modal) {
        modal.classList.add("hidden");
    }

}


function setupModals() {

    document.querySelectorAll("[data-close]").forEach(button => {

        button.addEventListener("click", () => {
            closeModal(button.dataset.close);
        });

    });

    document.querySelectorAll(".modal").forEach(modal => {

        modal.addEventListener("click", event => {

            if (event.target === modal) {
                modal.classList.add("hidden");
            }

        });

    });

    setupBookDetailsForm();

}


/* ===================== 31. KEYBOARD SHORTCUTS ===================== */

document.addEventListener("keydown", event => {

    if (!currentBook) return;

    if (event.target.matches("input, textarea, select")) {
        return;
    }

    if (!elements.readerSection.classList.contains("active")) {
        return;
    }

    if (event.key === "ArrowRight") {
        event.preventDefault();
        nextPage();
    }

    if (event.key === "ArrowLeft") {
        event.preventDefault();
        previousPage();
    }

    if (event.key.toLowerCase() === "b") {
        saveBookmark();
    }

});


/* ===================== 32. START APPLICATION ===================== */

setupThemeToggle();
setupLanguageControl();

initialiseApp();
