// Manage the books here
class Book {
    constructor(title, author, pages, isRead = false, id = crypto.randomUUID()) {
        this.id = id;
        this.title = title;
        this.author = author;
        this.pages = pages;
        this.isRead = isRead;
    }

    toggleReadStatus() {
        this.isRead = !this.isRead;
    }

    static fromJSON(obj) {
        return new Book(obj.title, obj.author, obj.pages, obj.isRead, obj.id);
    }
}

// Functions to manage the library
class Library {
    constructor() {
        this.books = this.loadFromLocalStorage();
    }

    addBook(book) {
        this.books.push(book);
        this.saveToLocalStorage();
    }

    deleteBook(id) {
        this.books = this.books.filter(book => book.id !== id);
        this.saveToLocalStorage();
    }

    toggleRead(id) {
        const book = this.getBook(id);
        if(book) {
            book.toggleReadStatus();
            this.saveToLocalStorage();
        }
        
    }

    updateBook(id, updatedData) {
        const book = this.getBook(id);
        if (book) {
            book.title = updatedData.title;
            book.author = updatedData.author;
            book.pages = updatedData.pages;
            book.isRead = updatedData.isRead;
            this.saveToLocalStorage();
        }
    }

    getBook(id) {
        return this.books.find(b => b.id === id);
    }

    saveToLocalStorage() {
        localStorage.setItem('library', JSON.stringify(this.books));
    }

    loadFromLocalStorage() {
        const data = localStorage.getItem('library');
        return data ? JSON.parse(data).map(Book.fromJSON): [];
    }
}

// Form validation using the Constraint Validation API
class FormValidator {
    constructor(form) {
        this.form = form;
        this.fields = [...form.querySelectorAll('input[required]')];

        // Validate as the user types
        this.fields.forEach(field => {
            field.addEventListener('input', () => this.validateField(field));
        });
    }

    validateField(field) {
        // `required` accepts whitespace-only text, so catch that ourselves
        field.setCustomValidity('');
        if (field.type === 'text' && field.value.length > 0 && field.value.trim() === '') {
            field.setCustomValidity(`${field.placeholder} can't be only spaces.`);
        }

        const error = field.nextElementSibling;
        if (field.validity.valid) {
            error.textContent = '';
            field.classList.remove('invalid');
            return true;
        }

        error.textContent = this.getErrorMessage(field);
        field.classList.add('invalid');
        return false;
    }

    getErrorMessage(field) {
        const name = field.placeholder;
        const { validity } = field;

        if (validity.customError) return field.validationMessage;
        if (validity.badInput) return `${name} must be a number.`;
        if (validity.valueMissing) return `${name} is required.`;
        if (validity.rangeUnderflow) return `${name} must be at least ${field.min}.`;
        if (validity.rangeOverflow) return `${name} can't be more than ${field.max}.`;
        if (validity.stepMismatch) return `${name} must be a whole number.`;
        if (validity.tooLong) return `${name} can't be longer than ${field.maxLength} characters.`;
        return field.validationMessage;
    }

    // Validate every field; focus the first invalid one
    validate() {
        const results = this.fields.map(field => this.validateField(field));
        const firstInvalid = this.fields.find((_, i) => !results[i]);
        if (firstInvalid) firstInvalid.focus();
        return !firstInvalid;
    }

    clearErrors() {
        this.fields.forEach(field => {
            field.setCustomValidity('');
            field.classList.remove('invalid');
            field.nextElementSibling.textContent = '';
        });
    }
}

// UI interactions and rendering
class LibraryUI {
    constructor() {
        this.library = new Library();
        this.currentEditingId = null;
        this.addValidator = new FormValidator(document.getElementById('bookForm'));
        this.editValidator = new FormValidator(document.getElementById('editForm'));
        this.initEventListeners();
        this.displayBooks();
    }

    initEventListeners() {
        // Add book form submission
        document.getElementById('bookForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addBook();
        });

        // Modal
        const modal = document.getElementById('editModal');
        const closeBtn = document.querySelector('.close');

        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });

        // Update book
        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateBook();
        });
    }

    addBook() {
        if (!this.addValidator.validate()) return;

        const title = document.getElementById('bookTitle').value.trim();
        const author = document.getElementById('bookAuthor').value.trim();
        const pages = parseInt(document.getElementById('bookPages').value);
        const isRead = document.getElementById('bookRead').checked;

        const book = new Book(title, author, pages, isRead);
        this.library.addBook(book);

        // Clear the form
        document.getElementById('bookForm').reset();

        // Book display
        this.displayBooks();
    }

    displayBooks() {
        const bookList = document.getElementById('bookList');
        bookList.innerHTML = '';

        if (this.library.books.length === 0) {
            bookList.innerHTML = '<p class="empty-message">You haven\'t added any books yet.</p>';
            return;
        }

        this.library.books.forEach(book => {
            const bookCard = this.createBookCard(book);
            bookList.appendChild(bookCard);
        });
    }

    createBookCard(book) {
        const div = document.createElement('div');
        div.className = 'book-card';

        const readStatus = book.isRead 
            ? `<span class="read-status read">✓ Read</span>` 
            : `<span class="read-status unread">✗ Not Read</span>`;

        div.innerHTML = `
            <h3>${book.title}</h3>
            <div class="book-info">
                <p><strong>Author:</strong> ${book.author}</p>
                <p><strong>Pages:</strong> ${book.pages}</p>
                <p><strong>Status:</strong> ${readStatus}</p>
            </div>
            <div class="book-actions">
                <button class="btn btn-edit" data-id="${book.id}">Edit</button>
                <button class="btn btn-delete" data-id="${book.id}">Delete</button>
                <button class="btn btn-toggle" data-id="${book.id}">Toggle Read</button>
            </div>
        `;

        // Edit button
        div.querySelector('.btn-edit').addEventListener('click', () => {
            this.openEditModal(book.id);
        });

        // Delete button
        div.querySelector('.btn-delete').addEventListener('click', () => {
            if (confirm(`Are you sure you want to delete "${book.title}"?`)) {
                this.deleteBook(book.id);
            }
        });

        //Toggle button
        div.querySelector('.btn-toggle').addEventListener('click', () => {
            this.toggleRead(book.id);
        });

        return div;
    }

    openEditModal(id) {
        const book = this.library.getBook(id);
        if (!book) return;

        this.currentEditingId = id;

        document.getElementById('editTitle').value = book.title;
        document.getElementById('editAuthor').value = book.author;
        document.getElementById('editPages').value = book.pages;
        document.getElementById('editRead').checked = book.isRead;

        // Don't show errors left over from a previous edit
        this.editValidator.clearErrors();

        document.getElementById('editModal').style.display = 'block';
    }

    updateBook() {
        if (!this.editValidator.validate()) return;

        const title = document.getElementById('editTitle').value.trim();
        const author = document.getElementById('editAuthor').value.trim();
        const pages = parseInt(document.getElementById('editPages').value);
        const isRead = document.getElementById('editRead').checked;

        this.library.updateBook(this.currentEditingId, {
            title,
            author,
            pages,
            isRead
        });

        document.getElementById('editModal').style.display = 'none';
        this.displayBooks();
    }

    deleteBook(id) {
        this.library.deleteBook(id);
        this.displayBooks();
    }

    toggleRead(id) {
        this.library.toggleRead(id);
        this.displayBooks();
    }
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    new LibraryUI();
});
