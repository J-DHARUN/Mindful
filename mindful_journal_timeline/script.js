document.addEventListener('DOMContentLoaded', () => {
    initCalendar();
});

let currentDate = new Date();
let selectedDate = new Date(); // Defaults to today
let entriesCache = {};

function initCalendar() {
    // seedDemoData(); // Removed in favor of shared data
    loadEntries();
    renderCalendar(currentDate);
    renderDayInfo(selectedDate);
}

function seedDemoData() {
    const existing = localStorage.getItem('mindful_entries');
    if (existing && JSON.parse(existing).length > 0) return;

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const demoEntries = [
        {
            id: "demo-1", // Using consistent IDs
            title: "Morning Reflection",
            date: new Date(year, month, now.getDate() - 1, 8, 30).toISOString(),
            content: "<p>Woke up feeling refreshed today. The sun is shining and I'm ready to tackle the project.</p>",
            mood: "Calm",
            tags: ["Morning", "Gratitude"]
        },
        {
            id: "demo-2",
            title: "Anxiety about the Presentation",
            date: new Date(year, month, now.getDate() - 3, 14, 15).toISOString(),
            content: "<p>My heart is racing a bit. The presentation is tomorrow.</p>",
            mood: "Anxious",
            tags: ["Work", "Anxiety"]
        },
        {
            id: "demo-3",
            title: "A Walk in the Park",
            date: new Date(year, month, now.getDate() - 5, 17, 0).toISOString(),
            content: "<p>Took a long walk this evening. Saw a beautiful sunset.</p>",
            mood: "Peaceful",
            tags: ["Nature", "Wellness"]
        },
        {
            id: "demo-4",
            title: "Sunday Reset",
            date: new Date(year, month, now.getDate() - 7, 10, 0).toISOString(),
            content: "<p>Meal prepped for the week, cleaned the apartment, and did some yoga.</p>",
            mood: "Productive",
            tags: ["Routine"]
        },
        {
            id: "demo-5",
            title: "Late Night Thoughts",
            date: new Date(year, month, now.getDate() - 2, 23, 45).toISOString(),
            content: "<p>Can't sleep. Thinking about the conversation with mom.</p>",
            mood: "Regret",
            tags: ["Family"]
        }
    ];

    localStorage.setItem('mindful_entries', JSON.stringify(demoEntries));
    console.log("Seeded demo data from Calendar");
}

function loadEntries() {
    try {
        // Use shared data manager
        const entries = window.DiaryManager ? window.DiaryManager.getEntries() : [];

        // Index entries by date string (YYYY-MM-DD) for fast lookup
        entriesCache = entries.reduce((acc, entry) => {
            // Parse date securely
            // entry.date is likely ISO string from DiaryManager
            const dateObj = new Date(entry.date);

            // Validate date
            if (isNaN(dateObj.getTime())) return acc;

            const key = dateObj.toDateString();
            if (!acc[key]) acc[key] = [];

            // Add a timestamp property if missing, for the UI
            if (!entry.timestamp) {
                entry.timestamp = dateObj.toISOString();
            }

            acc[key].push(entry);
            return acc;
        }, {});

        // Update Total Count
        const totalEl = document.getElementById('total-entries-count');
        if (totalEl) totalEl.textContent = entries.length;

    } catch (e) {
        console.error("Error loading entries:", e);
        entriesCache = {};
    }
}

function renderCalendar(date) {
    const grid = document.getElementById('calendar-grid');
    const monthDisplay = document.getElementById('month-display');
    if (!grid || !monthDisplay) return;

    grid.innerHTML = '';

    // Set Header
    const options = { month: 'long', year: 'numeric' };
    monthDisplay.textContent = date.toLocaleDateString('en-US', options);

    // Calc Grid
    const year = date.getFullYear();
    const month = date.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const daysInMonth = lastDayOfMonth.getDate();
    // 0 = Sun, 1 = Mon...
    const startingDayOfWeek = firstDayOfMonth.getDay();

    // padding for previous month
    for (let i = 0; i < startingDayOfWeek; i++) {
        const cell = document.createElement('div');
        cell.className = "bg-mindful-bg/30 border-b border-r border-mindful-border min-h-[100px]";
        grid.appendChild(cell);
    }

    // Days
    const todayStr = new Date().toDateString();

    for (let d = 1; d <= daysInMonth; d++) {
        const currentDayDate = new Date(year, month, d);
        const dateStr = currentDayDate.toDateString();
        const isToday = dateStr === todayStr;
        const isSelected = selectedDate && dateStr === selectedDate.toDateString();

        const hasEntries = entriesCache[dateStr] && entriesCache[dateStr].length > 0;

        const cell = document.createElement('div');
        // Styling matches "Card" look but flattened for grid
        let bgClass = isSelected ? "bg-mindful-gold/10 ring-inset ring-2 ring-mindful-gold" : "bg-mindful-surface hover:bg-white/5";
        if (isToday && !isSelected) bgClass = "bg-mindful-surface ring-inset ring-1 ring-mindful-gold/50";

        cell.className = `relative p-2 min-h-[100px] border-b border-r border-mindful-border cursor-pointer transition-all flex flex-col justify-between group ${bgClass}`;
        cell.onclick = () => selectDay(currentDayDate);

        // Day Number
        const dayNumClass = isToday ? "bg-mindful-gold text-mindful-bg px-2 rounded-full" : "text-mindful-text/80";
        const dayNumWeight = isToday ? "font-bold" : "font-medium";

        let html = `
            <div class="flex justify-between items-start">
                <span class="text-sm ${dayNumWeight} ${dayNumClass}">${d}</span>
                ${hasEntries ? `<div class="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]"></div>` : ''}
            </div>
        `;

        // Preview (if entries)
        if (hasEntries) {
            const entry = entriesCache[dateStr][0]; // Show first entry title
            html += `
                <div class="mt-2 text-[10px] text-mindful-text/60 line-clamp-2 leading-tight group-hover:text-mindful-text transition-colors">
                    ${escapeHtml(entry.title || entry.content)}
                </div>
            `; // Note: using content as fallback if no title
        }

        cell.innerHTML = html;
        grid.appendChild(cell);
    }
}

function selectDay(date) {
    selectedDate = date;
    renderCalendar(currentDate); // Re-render to show selection highlight
    renderDayInfo(date);
}

function renderDayInfo(date) {
    const display = document.getElementById('selected-date-display');
    const badge = document.getElementById('today-badge');
    const content = document.getElementById('day-content');

    if (display) display.textContent = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

    const isToday = date.toDateString() === new Date().toDateString();
    if (badge) badge.classList.toggle('hidden', !isToday);

    if (!content) return;
    content.innerHTML = '';

    const dateKey = date.toDateString();
    const entries = entriesCache[dateKey] || [];

    if (entries.length === 0) {
        content.innerHTML = `
            <div class="flex flex-col items-center justify-center text-center h-full pt-10 opacity-50">
                <span class="material-icons-round text-5xl mb-4 text-mindful-muted">edit_off</span>
                <p class="text-mindful-text mb-6">No entries for this day.</p>
                ${isToday ? `<a href="../mindful_diary_editor/index.html" class="text-mindful-gold hover:underline">Write something now?</a>` : ''}
            </div>
        `;
        return;
    }

    // Render Entries List
    entries.forEach(entry => {
        const item = document.createElement('div');
        item.className = "mb-4 bg-mindful-bg p-4 rounded-xl border border-mindful-border hover:border-mindful-gold/30 transition-colors cursor-pointer group";
        item.onclick = () => openReadModal(entry); // Click to Read

        const timestamp = new Date(entry.timestamp || entry.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const title = entry.title || "Untitled Entry";

        // Strip HTML for preview
        let previewText = (entry.content || "").replace(/<[^>]*>?/gm, '');
        if (previewText.length > 100) previewText = previewText.substring(0, 100) + "...";

        item.innerHTML = `
            <div class="flex justify-between items-center mb-2">
                <span class="text-xs font-bold text-mindful-muted uppercase tracking-wider">${entry.readTime || timestamp}</span>
                <span class="material-icons-round text-mindful-gold opacity-0 group-hover:opacity-100 transition-opacity text-sm">visibility</span>
            </div>
            <h4 class="font-serif font-bold text-lg text-mindful-text mb-1">${escapeHtml(title)}</h4>
            <p class="text-sm text-mindful-text/60 leading-relaxed line-clamp-3">${escapeHtml(previewText)}</p>
        `;

        content.appendChild(item);
    });
}

// Modal Logic
function openReadModal(entry) {
    const modal = document.getElementById('read-entry-modal');
    if (!modal) return;

    document.getElementById('read-title').textContent = entry.title || "Untitled Entry";
    document.getElementById('read-date').textContent = new Date(entry.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById('read-content').innerHTML = entry.content || "<p class='italic text-mindful-text-muted'>No content.</p>";

    modal.classList.remove('hidden');
    requestAnimationFrame(() => {
        modal.classList.remove('opacity-0');
        modal.querySelector('div').classList.remove('scale-95');
    });
}

function closeReadModal() {
    const modal = document.getElementById('read-entry-modal');
    if (!modal) return;
    modal.classList.add('opacity-0');
    modal.querySelector('div').classList.add('scale-95');
    setTimeout(() => modal.classList.add('hidden'), 300);
}

// Global Close
window.onclick = (e) => {
    const modal = document.getElementById('read-entry-modal');
    if (e.target === modal) closeReadModal();
}

// Helpers
function changeMonth(delta) {
    currentDate.setMonth(currentDate.getMonth() + delta);
    renderCalendar(currentDate);
}

function goToToday() {
    currentDate = new Date();
    selectedDate = new Date();
    renderCalendar(currentDate);
    renderDayInfo(selectedDate);
}

// AI Analysis Logic
async function analyzeMonth() {
    const modal = document.getElementById('month-insights-modal');
    const content = document.getElementById('insights-content');

    if (modal) {
        modal.classList.remove('hidden');
        requestAnimationFrame(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('div').classList.remove('scale-95');
        });
    }

    // 1. Collect Data
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthName = currentDate.toLocaleDateString('en-US', { month: 'long' });

    // Aggregate text from this month's entries
    let combinedText = "";
    let entryCount = 0;

    for (const [dateStr, entries] of Object.entries(entriesCache)) {
        const d = new Date(dateStr);
        if (d.getFullYear() === year && d.getMonth() === month) {
            entries.forEach(e => {
                const text = (e.content || "").replace(/<[^>]*>?/gm, ' ');
                combinedText += `Date: ${dateStr}\nEntry: ${text}\n\n`;
                entryCount++;
            });
        }
    }

    if (entryCount < 2) {
        content.innerHTML = `
            <div class="text-center py-10">
                <span class="material-icons-round text-5xl text-mindful-muted mb-4">edit_note</span>
                <p class="text-lg">Not enough entries to analyze yet.</p>
                <p class="text-mindful-text-muted text-sm">Try writing at least 2 entries this month!</p>
            </div>`;
        return;
    }

    // 2. Call AI
    content.innerHTML = `
        <div class="flex flex-col items-center justify-center h-48 animate-pulse text-mindful-gold">
            <span class="material-icons-round text-4xl mb-4">psychology</span>
            <p>Scanning ${entryCount} entries from ${monthName}...</p>
        </div>
    `;

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prompt: `You are an empathetic analyst. Analyze these journal entries from ${monthName}.
                
                ${combinedText.substring(0, 3000)} 
                
                Provide a structured monthly review in JSON format:
                {
                    "theme": "A short 3-5 word theme for the month",
                    "mood_summary": "1 sentence on the emotional arc",
                    "key_insight": "One deep psychological insight observed",
                    "growth_area": "One area where the user showed resilience or growth"
                }
                
                Keep it compassionate and strictly JSON.`
            })
        });

        const data = await response.json();
        const aiText = data.response;

        // Parse JSON
        let result = {};
        try {
            const jsonMatch = aiText.match(/\{[\s\S]*\}/);
            const jsonStr = jsonMatch ? jsonMatch[0] : aiText;
            result = JSON.parse(jsonStr);
        } catch (e) {
            // Fallback
            result = {
                theme: "Reflection & Growth",
                mood_summary: aiText.substring(0, 100) + "...",
                key_insight: "You are consistent in your practice.",
                growth_area: "Continued mindfulness."
            };
        }

        // 3. Render
        content.innerHTML = `
            <div class="space-y-6">
                <div class="text-center mb-6">
                    <span class="text-xs font-bold text-mindful-gold uppercase tracking-widest">Theme of the Month</span>
                    <h3 class="text-3xl font-serif font-bold text-mindful-text mt-2">"${result.theme}"</h3>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="bg-white/5 p-4 rounded-xl border border-white/5">
                        <h4 class="font-bold text-mindful-gold mb-2 flex items-center gap-2"><span class="material-icons-round text-sm">timeline</span> Emotional Arc</h4>
                        <p class="text-sm">${result.mood_summary}</p>
                    </div>
                    <div class="bg-white/5 p-4 rounded-xl border border-white/5">
                        <h4 class="font-bold text-mindful-gold mb-2 flex items-center gap-2"><span class="material-icons-round text-sm">psychology</span> Key Insight</h4>
                        <p class="text-sm">${result.key_insight}</p>
                    </div>
                </div>

                <div class="bg-mindful-gold/10 p-5 rounded-xl border border-mindful-gold/20">
                    <h4 class="font-bold text-mindful-gold mb-2 flex items-center gap-2"><span class="material-icons-round text-sm">spa</span> Growth Moment</h4>
                    <p class="text-mindful-text/90 italic">"${result.growth_area}"</p>
                </div>
            </div>
        `;

    } catch (e) {
        content.innerHTML = `<p class="text-red-400 text-center">Analysis failed. Please try again.</p>`;
    }
}

function closeInsightsModal() {
    const modal = document.getElementById('month-insights-modal');
    if (modal) {
        modal.classList.add('opacity-0');
        modal.querySelector('div').classList.add('scale-95');
        setTimeout(() => modal.classList.add('hidden'), 300);
    }
}

function escapeHtml(text) {
    if (typeof text !== 'string') return text || '';
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
