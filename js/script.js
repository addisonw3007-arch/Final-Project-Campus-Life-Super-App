/*
 * Campus Life Super App
 * Manages student interactions, local storage,
 * and external API requests.
 */

/* ========================================
   CAMPUS LIFE SUPER APP
   Shared JavaScript functionality
======================================== */

// Manage tasks and calendar events using browser storage.
function setupList(formId, listId, key, makeLabel) {
    const form = document.getElementById(formId);
    const list = document.getElementById(listId);

    if (!form || !list) return;

    const isTask = key === 'campus-tasks';
    let items = [];

    const message = document.createElement('p');
    message.className = 'small mt-2';
    message.setAttribute('role', 'status');
    form.after(message);

    // Load saved items and preserve older MVP data.
    try {
        const saved = JSON.parse(localStorage.getItem(key) || '[]');

        if (Array.isArray(saved)) {
            items = saved.map(item =>
                typeof item === 'string'
                    ? { label: item, completed: false }
                    : item
            ).filter(item =>
                item &&
                typeof item.label === 'string' &&
                item.label.trim() &&
                item.label.trim() !== '—'
            );
        }
    } catch {
        message.textContent = 'Saved items could not be loaded.';
    }

    // Save changes to localStorage.
    function save() {
        try {
            localStorage.setItem(key, JSON.stringify(items));
        } catch {
            message.textContent = 'Changes could not be saved permanently.';
        }

        render();
    }

    // Display saved tasks and events.
    function render() {
        list.replaceChildren();

        if (!isTask) {
            items.sort((a, b) =>
                a.label.slice(-10).localeCompare(b.label.slice(-10))
            );
        }

        if (items.length === 0) {
            const empty = document.createElement('li');
            empty.className = 'list-group-item text-muted';
            empty.textContent = isTask
                ? 'No tasks yet. Add one above!'
                : 'No upcoming events added.';

            list.append(empty);
            return;
        }

        items.forEach((item, index) => {
            const li = document.createElement('li');
            li.className =
                'list-group-item d-flex align-items-center gap-2';

            const label = document.createElement('span');
            label.textContent = item.label;
            label.className = 'flex-grow-1';

            // Allow students to mark tasks as complete.
            if (isTask) {
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.className = 'form-check-input';
                checkbox.checked = Boolean(item.completed);

                checkbox.setAttribute(
                    'aria-label',
                    `Mark ${item.label} as completed`
                );

                label.classList.toggle('completed-task', checkbox.checked);

                checkbox.addEventListener('change', () => {
                    item.completed = checkbox.checked;
                    label.classList.toggle(
                        'completed-task',
                        checkbox.checked
                    );

                    try {
                        localStorage.setItem(key, JSON.stringify(items));
                    } catch {
                        message.textContent = 'Unable to save task status.';
                    }
                });

                li.append(checkbox);
            }

            // Accessible remove button.
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'btn btn-sm btn-outline-secondary';
            remove.textContent = 'Remove';

            remove.setAttribute(
                'aria-label',
                `Remove ${item.label}`
            );

            remove.addEventListener('click', () => {
                items.splice(index, 1);
                message.textContent = `${item.label} removed.`;
                save();

                form.querySelector('input')?.focus();
            });

            li.append(label, remove);
            list.append(li);
        });
    }

    // Validate and submit new items.
    form.addEventListener('submit', event => {
        event.preventDefault();

        const label = makeLabel();

        if (!label.trim()) {
            message.textContent = 'Please complete all required fields.';
            return;
        }

        const duplicate = items.some(item =>
            item.label.toLowerCase() === label.toLowerCase()
        );

        if (duplicate) {
            message.textContent = 'This item has already been added.';
            return;
        }

        items.push({
            label: label,
            completed: false
        });

        message.textContent = 'Successfully added!';
        save();
        form.reset();

        form.querySelector('input')?.focus();
    });

    render();
}

// Initialize student task list.
setupList(
    'task-form',
    'tasks',
    'campus-tasks',
    () => document.getElementById('task-title').value.trim()
);

// Initialize calendar with complete input validation.
setupList(
    'event-form',
    'events',
    'campus-events',
    () => {
        const title = document.getElementById('event-title').value.trim();
        const date = document.getElementById('event-date').value;

        // Prevent incomplete events from being saved.
        if (!title || !date) {
            return '';
        }

        return `${title} — ${date}`;
    }
);

/* ========================================
   TUTORING SEARCH
======================================== */

const subject = document.getElementById('subject');

if (subject) {
    const results = document.createElement('p');
    results.className = 'small text-muted';
    results.setAttribute('role', 'status');
    document.getElementById('subjects').after(results);

    subject.addEventListener('input', () => {
        const query = subject.value.trim().toLowerCase();
        const subjects = document.querySelectorAll('#subjects li');

        let matches = 0;

        subjects.forEach(item => {
            const match = item.textContent
                .toLowerCase()
                .includes(query);

            item.hidden = !match;

            if (match) matches++;
        });

        results.textContent = matches === 0
            ? 'No matching subjects found.'
            : `${matches} matching subject(s).`;
    });
}

/* ========================================
   WEATHER API — OPEN-METEO
======================================== */

const weatherButton = document.getElementById('weather-button');

if (weatherButton) {
    weatherButton.addEventListener('click', async () => {
        const status = document.getElementById('weather');

        status.textContent = 'Loading current weather...';
        weatherButton.disabled = true;

        const weatherURL =
            'https://api.open-meteo.com/v1/forecast' +
            '?latitude=39.25&longitude=-94.42' +
            '&current=temperature_2m,wind_speed_10m,relative_humidity_2m,apparent_temperature' +
            '&temperature_unit=fahrenheit&wind_speed_unit=mph';

        try {
            const response = await fetch(weatherURL);

            if (!response.ok) {
                throw new Error('Weather request failed.');
            }

            const data = await response.json();
            const current = data.current;

            status.textContent =
                `Temperature: ${current.temperature_2m} °F | ` +
                `Feels like: ${current.apparent_temperature} °F | ` +
                `Humidity: ${current.relative_humidity_2m}% | ` +
                `Wind: ${current.wind_speed_10m} mph`;

        } catch (error) {
            status.textContent =
                'Weather is currently unavailable. Please try again.';

            console.error('Weather API error:', error);

        } finally {
            weatherButton.disabled = false;
        }
    });
}

/* ========================================
   SECOND API — LIBRARY BOOK SEARCH
======================================== */

const bookForm = document.getElementById('book-form');

if (bookForm) {
    bookForm.addEventListener('submit', async event => {
        event.preventDefault();

        const query = document.getElementById('book-query').value.trim();
        const results = document.getElementById('book-results');
        const status = document.getElementById('book-status');
        const button = bookForm.querySelector('button');

        if (!query) {
            status.textContent = 'Please enter a book title or author.';
            return;
        }

        results.replaceChildren();
        status.textContent = 'Searching for books...';
        button.disabled = true;

        try {
            const response = await fetch(
                'https://openlibrary.org/search.json?q=' +
                encodeURIComponent(query) +
                '&fields=key,title,author_name,first_publish_year&limit=6'
            );

            if (!response.ok) {
                throw new Error('Book search failed.');
            }

            const data = await response.json();

            if (!data.docs.length) {
                status.textContent = 'No books found. Try another search.';
                return;
            }

            data.docs.forEach(book => {
                const item = document.createElement('li');
                item.className = 'list-group-item';

                const title = document.createElement('strong');
                title.textContent = book.title;

                const details = document.createElement('p');
                details.className = 'small mb-1';

                details.textContent =
                    `${book.author_name?.join(', ') || 'Unknown author'} · ` +
                    `${book.first_publish_year || 'Unknown year'}`;

                const link = document.createElement('a');
                link.href = 'https://openlibrary.org' + book.key;
                link.textContent = 'View book information';
                link.target = '_blank';
                link.rel = 'noopener noreferrer';

                item.append(title, details, link);
                results.append(item);
            });

            status.textContent = `Showing ${data.docs.length} results.`;

        } catch (error) {
            status.textContent =
                'Book search is unavailable. Please try again.';

            console.error('Open Library API error:', error);

        } finally {
            button.disabled = false;
        }
    });
}
