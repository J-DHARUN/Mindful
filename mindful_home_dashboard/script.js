document.addEventListener('DOMContentLoaded', () => {
    updateDate();
    updateGreeting();
    loadUserName();
    setupDailyPrompt();
    setupNewEntryButton();
    // seedDemoData(); // Removed in favor of shared data
    loadStats();
    loadRecentEntries();
    updateMoodLandscape();
});

// ... existing functions ...

function seedDemoData() {
    const existing = localStorage.getItem('mindful_entries');
    if (existing && JSON.parse(existing).length > 0) return; // Don't overwrite if data exists

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const demoEntries = [
        {
            id: "demo-1",
            title: "Morning Reflection",
            date: new Date(year, month, now.getDate() - 1, 8, 30).toISOString(),
            content: "<p>Woke up feeling refreshed today. The sun is shining and I'm ready to tackle the project. I need to remember to breathe through the stressful moments.</p>",
            mood: "Calm",
            tags: ["Morning", "Gratitude"]
        },
        {
            id: "demo-2",
            title: "Anxiety about the Presentation",
            date: new Date(year, month, now.getDate() - 3, 14, 15).toISOString(),
            content: "<p>My heart is racing a bit. The presentation is tomorrow. I know I'm prepared, but the jittery feeling won't go away. I'll try the 4-7-8 breathing technique.</p>",
            mood: "Anxious",
            tags: ["Work", "Anxiety"]
        },
        {
            id: "demo-3",
            title: "A Walk in the Park",
            date: new Date(year, month, now.getDate() - 5, 17, 0).toISOString(),
            content: "<p>Took a long walk this evening. Saw a beautiful sunset. It's amazing how nature can reset your perspective. The problems from this morning seem so small now.</p>",
            mood: "Peaceful",
            tags: ["Nature", "Wellness"]
        },
        {
            id: "demo-4",
            title: "Sunday Reset",
            date: new Date(year, month, now.getDate() - 7, 10, 0).toISOString(),
            content: "<p>Meal prepped for the week, cleaned the apartment, and did some yoga. Feeling simplified and organized. Ready for whatever the week brings.</p>",
            mood: "Productive",
            tags: ["Routine"]
        },
        {
            id: "demo-5",
            title: "Late Night Thoughts",
            date: new Date(year, month, now.getDate() - 2, 23, 45).toISOString(),
            content: "<p>Can't sleep. Thinking about the conversation with mom. I wish I had been more patient. I'll call her tomorrow.</p>",
            mood: "Regret",
            tags: ["Family"]
        }
    ];

    localStorage.setItem('mindful_entries', JSON.stringify(demoEntries));

    // Also seed stats
    const stats = {
        totalEntries: 5,
        currentStreak: '3 Days',
        dominantMood: 'Calm'
    };
    localStorage.setItem('mindful_stats', JSON.stringify(stats));

    console.log("Demo data seeded!");
}

function setupNewEntryButton() {
    const newEntryBtn = document.getElementById('new-entry-btn');
    if (newEntryBtn) {
        newEntryBtn.addEventListener('click', () => {
            window.location.href = '../mindful_diary_editor/index.html';
        });
    }
}

function updateDate() {
    const dateElement = document.getElementById('current-date');
    if (dateElement) {
        const now = new Date();
        const options = { weekday: 'long', month: 'short', day: 'numeric' };
        dateElement.textContent = now.toLocaleDateString('en-US', options);
    }
}

function updateGreeting() {
    const greetingElement = document.getElementById('greeting-text');
    if (!greetingElement) return;

    const hour = new Date().getHours();
    let greeting = 'Welcome back,';

    if (hour >= 5 && hour < 12) {
        greeting = 'Good morning,';
    } else if (hour >= 12 && hour < 18) {
        greeting = 'Good afternoon,';
    } else {
        greeting = 'Good evening,';
    }

    greetingElement.textContent = greeting;
}

function loadUserName() {
    const userNameElement = document.getElementById('user-name');
    if (userNameElement) {
        const savedName = localStorage.getItem('firstName');
        if (savedName) {
            userNameElement.textContent = savedName;
        } else {
            userNameElement.textContent = 'Friend';
        }
    }
}

// ... existing functions ...

function loadStats() {
    // defaults
    const defaultStats = {
        totalEntries: 0,
        currentStreak: '0 Days',
        dominantMood: '-'
    };

    let stats = defaultStats;

    // Use Shared Manager
    if (window.DiaryManager) {
        stats = window.DiaryManager.getStats();
    }

    // Update UI
    // Note: We need to target the elements correctly.
    // Based on HTML structure:
    const startCards = document.querySelectorAll('.stats-card');

    if (startCards.length >= 3) {
        // Total Entries
        const totalVal = startCards[0].querySelector('.text-3xl');
        if (totalVal) totalVal.textContent = stats.totalEntries;

        // Current Streak
        const streakVal = startCards[1].querySelector('.text-3xl');
        if (streakVal) streakVal.textContent = stats.currentStreak;

        // Dominant Mood
        const moodVal = startCards[2].querySelector('.text-3xl');
        if (moodVal) moodVal.textContent = stats.dominantMood;
    }
}

function loadRecentEntries() {
    const container = document.getElementById('recent-entries-container');
    if (!container) return;

    let entries = [];
    if (window.DiaryManager) {
        entries = window.DiaryManager.getEntries();
    }

    // Sort Date Descending
    entries.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Take top 3
    const recent = entries.slice(0, 3);

    if (recent.length === 0) {
        container.innerHTML = `<p class="text-slate-500 text-center py-4">No entries yet. Start writing!</p>`;
        return;
    }

    container.innerHTML = recent.map(entry => {
        const dateObj = new Date(entry.date);
        const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

        // Strip HTML
        const preview = (entry.content || "").replace(/<[^>]*>?/gm, '').substring(0, 120) + "...";
        const tag = (entry.tags && entry.tags.length > 0) ? entry.tags[0] : 'Journal';
        const color = entry.moodColor || '#d4a574'; // Default gold

        return `
        <div class="group relative bg-surface-dark rounded-xl p-5 border border-slate-800 hover:border-primary/50 transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer" onclick="window.location.href='../mindful_journal_timeline/index.html'">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between mb-3">
                <div class="flex items-center gap-3">
                    <div class="w-2 h-2 rounded-full shadow-[0_0_8px_rgba(212,165,116,0.5)]" style="background-color: ${color}"></div>
                    <h4 class="text-lg font-semibold font-display text-text-main group-hover:text-primary transition-colors">
                        ${entry.title}
                    </h4>
                </div>
                <span class="text-xs text-slate-400 mt-2 sm:mt-0 font-medium font-body bg-slate-800/50 px-3 py-1 rounded-full border border-slate-700">
                    ${dateStr}
                </span>
            </div>
            <p class="text-slate-400 text-sm leading-relaxed line-clamp-2 mb-3 font-body">
                ${preview}
            </p>
            <div class="flex items-center gap-4 text-xs text-slate-500 font-body">
                <span class="flex items-center gap-1"><span class="material-icons-round text-base">schedule</span> ${entry.readTime || '1 min'}</span>
                <span class="flex items-center gap-1"><span class="material-icons-round text-base">label</span> ${tag}</span>
            </div>
        </div>
        `;
    }).join('');
}

function setupDailyPrompt() {
    const promptElement = document.getElementById('daily-prompt-text');
    const answerBtn = document.querySelector('.answer-now-btn');
    const rerollBtn = document.getElementById('reroll-prompt-btn');

    if (promptElement) {
        fetchDailyPrompt();
    }

    if (rerollBtn) {
        rerollBtn.addEventListener('click', (e) => {
            // Add spin animation
            const icon = rerollBtn.querySelector('.material-icons-round');
            if (icon) icon.classList.add('animate-spin');

            fetchDailyPrompt(true).finally(() => {
                if (icon) icon.classList.remove('animate-spin');
            });
        });
    }

    if (answerBtn) {
        answerBtn.addEventListener('click', () => {
            const currentPrompt = promptElement.innerText.replace(/^"|"$/g, ''); // Remove quotes

            // Seamless Transition: Save as draft
            const draft = {
                id: Date.now().toString(),
                title: currentPrompt,
                content: "<p>My thoughts...</p>", // Optional initial content
                date: new Date().toISOString()
            };
            localStorage.setItem('current_draft', JSON.stringify(draft));

            window.location.href = '../mindful_diary_editor/index.html';
        });
    }
}

async function fetchDailyPrompt(forceNew = false) {
    const promptElement = document.getElementById('daily-prompt-text');
    const today = new Date().toISOString().split('T')[0];
    const storageKey = `daily_prompt_${today}`;

    // 1. Check Cache (unless rerolling)
    if (!forceNew) {
        const cached = localStorage.getItem(storageKey);
        if (cached) {
            promptElement.textContent = `"${cached}"`;
            return;
        }
    }

    // 2. Fetch from AI
    promptElement.textContent = "Thinking of a question...";
    promptElement.classList.add('animate-pulse');

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prompt: "Generate a very simple, 1-sentence journaling question. It should be easy to answer and beginner-friendly. Maximum 10 words. No complex vocabulary. Just the question."
            }),
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        const data = await response.json();

        if (data.error) throw new Error(data.error);

        const question = data.response.replace(/^"|"$/g, '').trim(); // Clean quotes

        // Update UI
        promptElement.textContent = `"${question}"`;
        promptElement.classList.remove('animate-pulse');

        // Cache it
        localStorage.setItem(storageKey, question);

    } catch (e) {
        console.error("Prompt Fetch Failed", e);
        // Fallback
        const fallbacks = [
            "What is one thing you are grateful for right now?",
            "How can you be kind to yourself today?",
            "What is a small win you had recently?"
        ];
        const random = fallbacks[Math.floor(Math.random() * fallbacks.length)];
        promptElement.textContent = `"${random}"`;
        promptElement.classList.remove('animate-pulse');
    }
}

function updateMoodLandscape() {
    // Placeholder to show "live" aspect
    const descElement = document.getElementById('mood-landscape-desc');
    if (descElement) {
        // We could Randomize this slightly on reload to simulate "analysis"
        const variations = [
            "Your entries this week show a trend towards calmness, visualized here as a serene dark ocean.",
            "A mix of excitement and focus is visible in your landscape today.",
            "Visualizing a steady stream of gratitude and reflection."
        ];
        const randomOriginality = Math.floor(Math.random() * variations.length);
        // descElement.textContent = variations[randomOriginality]; 
        // Keeping it static for stability for now, but the function is ready.
    }
}
