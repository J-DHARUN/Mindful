/**
 * Mindful Diary - Shared Data Manager
 * Handles all interactions with localStorage for entries and stats.
 */

const DiaryManager = {
    STORAGE_KEY: 'mindful_entries',
    STATS_KEY: 'mindful_stats',

    // --- Core Data Access ---

    getEntries: function () {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            return JSON.parse(raw || '[]');
        } catch (e) {
            console.error("DiaryManager: Error loading entries", e);
            return [];
        }
    },

    saveEntry: function (entry) {
        const entries = this.getEntries();
        const existingIndex = entries.findIndex(e => e.id === entry.id);

        // Ensure timestamp
        if (!entry.timestamp) entry.timestamp = new Date().toISOString();
        if (!entry.date) entry.date = new Date().toISOString();

        if (existingIndex >= 0) {
            entries[existingIndex] = { ...entries[existingIndex], ...entry };
        } else {
            entries.push(entry);
        }

        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(entries));

        // Auto-recalculate stats on save
        this.calculateAndSaveStats();

        // Dispatch event for real-time UI updates across same-window scopes (if any)
        window.dispatchEvent(new CustomEvent('mindful_data_updated'));

        return entry;
    },

    deleteEntry: function (id) {
        const entries = this.getEntries().filter(e => e.id !== id);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(entries));
        this.calculateAndSaveStats();
    },

    // --- Statistics Logic ---

    getStats: function () {
        // Always recalculate to ensure freshness, or load cached if performance concerns arise (unlikely here)
        return this.calculateAndSaveStats();
    },

    calculateAndSaveStats: function () {
        const entries = this.getEntries();
        const stats = {
            totalEntries: entries.length,
            currentStreak: 0,
            dominantMood: 'Neutral'
        };

        // 1. Streak Calculation
        if (entries.length > 0) {
            // Sort by date desc
            const sortedDates = [...new Set(entries.map(e => new Date(e.date).toDateString()))]
                .sort((a, b) => new Date(b) - new Date(a));

            let streak = 0;
            const today = new Date().toDateString();
            const yesterday = new Date(new Date().setDate(new Date().getDate() - 1)).toDateString();

            // Check if streak is active (has entry today or yesterday)
            if (sortedDates[0] === today || sortedDates[0] === yesterday) {
                streak = 1;
                let currentDate = new Date(sortedDates[0]);

                for (let i = 1; i < sortedDates.length; i++) {
                    const prevDate = new Date(sortedDates[i]);
                    const diffTime = Math.abs(currentDate - prevDate);
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                    if (diffDays === 1) {
                        streak++;
                        currentDate = prevDate;
                    } else {
                        break;
                    }
                }
            }
            stats.currentStreak = `${streak} Days`;
        }

        // 2. Dominant Mood Calculation
        const moodCounts = {};
        entries.forEach(e => {
            const mood = e.mood || 'Neutral';
            moodCounts[mood] = (moodCounts[mood] || 0) + 1;
        });

        let maxCount = 0;
        let domMood = '-';
        for (const [mood, count] of Object.entries(moodCounts)) {
            if (count > maxCount) {
                maxCount = count;
                domMood = mood;
            }
        }
        stats.dominantMood = domMood;

        localStorage.setItem(this.STATS_KEY, JSON.stringify(stats));
        return stats;
    },

    // --- Seeding ---

    loadUserProfile: function () {
        // Elements with these IDs must exist in the HTML
        const nameEl = document.getElementById('sidebar-profile-name');
        const imgEl = document.getElementById('sidebar-profile-img');

        // Defaults
        const firstName = localStorage.getItem('firstName') || 'Elena';
        const lastName = localStorage.getItem('lastName') || 'R.';
        const profileImg = localStorage.getItem('profileImg') || 'https://lh3.googleusercontent.com/aida-public/AB6AXuB2c-1pMH72l01WzFDO_L22oXbR61tBRZR7VzsiHPrtvkvPaaJ1SQ6zDnYopqMRNSTFpK0SkEZZvo-i4ERskCjeOTNgh67yBdYiPFv4gzAVqYak-F8QYMtJA-Itsqu_VgwZSXjVDp4U_Ac6anLAm8aiDYtmZiZVmi_xb4w_UegS44nTyvag_Drx7vEAMivOIxPDAIULzccEtk3nov4VCq1SIzHdD2QpVa67KGVesEfZ2ywv7xf9HQx3Yv947OfBfNfo6zZmFH8gcTU';

        if (nameEl) nameEl.textContent = `${firstName} ${lastName.charAt(0)}.`;

        if (imgEl) {
            // Handle both IMG tag and DIV with background
            if (imgEl.tagName === 'IMG') {
                imgEl.src = profileImg;
            } else {
                imgEl.innerHTML = `<img src="${profileImg}" alt="Profile" class="w-full h-full object-cover">`;
            }
        }
    },

    seedData: function () {
        const currentEntries = this.getEntries();
        // If we have plenty of entries (e.g., > 10), assume already seeded or used.
        // But user asked for "fake" data, so we will inject specific demo IDs if missing.

        console.log("DiaryManager: Checking for Demo Data...");
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();

        // Helpers for relative dates
        const daysAgo = (d) => new Date(year, month, now.getDate() - d, 9 + (d % 12), 30).toISOString();
        const lastMonth = (d) => new Date(year, month - 1, d, 20, 15).toISOString();

        const demoEntries = [
            {
                id: "seed-1",
                title: "Fresh Start",
                date: daysAgo(0), // Today
                content: "<p>Beginning this journey with a clear mind. To new beginnings! I want to track my habits better this month.</p>",
                mood: "Optimistic",
                moodColor: "#4ade80",
                tags: ["Journal", "Start"],
                readTime: "1 min read"
            },
            {
                id: "seed-2",
                title: "Work Challenges",
                date: daysAgo(1),
                content: "<p>Focus was hard to find today. Too many distractions. I need to set better boundaries with my team.</p>",
                mood: "Frustrated",
                moodColor: "#f87171",
                tags: ["Work", "Focus"],
                readTime: "2 min read"
            },
            {
                id: "seed-3",
                title: "Evening Calm",
                date: daysAgo(2),
                content: "<p>The rain outside is soothing. Drinking tea and reading 'Atomic Habits'. Perfect end to the day.</p>",
                mood: "Calm",
                moodColor: "#60a5fa",
                tags: ["Evening", "Relax"],
                readTime: "1 min read"
            },
            {
                id: "seed-4",
                title: "Gratitude List",
                date: daysAgo(3),
                content: "<p>1. Coffee<br>2. Sunshine<br>3. Good health.<br>4. My cat purring.</p>",
                mood: "Grateful",
                moodColor: "#fbbf24",
                tags: ["Gratitude"],
                readTime: "1 min read"
            },
            {
                id: "seed-5",
                title: "Project Milestone",
                date: daysAgo(5),
                content: "<p>Finally finished the draft! It feels good to check that off the list. Treating myself to a nice dinner.</p>",
                mood: "Productive",
                moodColor: "#a78bfa",
                tags: ["Work", "Win"],
                readTime: "3 min read"
            },
            {
                id: "seed-6",
                title: "Sunday Reset",
                date: daysAgo(7),
                content: "<p>Cleaned the apartment, meal prepped, and planned the week. Feeling prepared.</p>",
                mood: "Organized",
                moodColor: "#2dd4bf",
                tags: ["Routine"],
                readTime: "2 min read"
            },
            {
                id: "seed-7",
                title: "Anxiety Spike",
                date: daysAgo(10),
                content: "<p>Woke up with a heavy chest. Not sure why. Adjusted my schedule to take it slow today.</p>",
                mood: "Anxious",
                moodColor: "#f472b6",
                tags: ["Mental Health"],
                readTime: "1 min read"
            },
            {
                id: "seed-8",
                title: "Nature Walk",
                date: daysAgo(14),
                content: "<p>Went to the park. The leaves are changing color. It was beautiful.</p>",
                mood: "Peaceful",
                moodColor: "#84cc16",
                tags: ["Nature"],
                readTime: "1 min read"
            },
            // Last Month Entries
            {
                id: "seed-9",
                title: "Last Month Review",
                date: lastMonth(28),
                content: "<p>Looking back at September. It was a mixed bag, but I learned a lot.</p>",
                mood: "Reflective",
                moodColor: "#9333ea",
                tags: ["Review"],
                readTime: "4 min read"
            },
            {
                id: "seed-10",
                title: "Old Memory",
                date: lastMonth(15),
                content: "<p>Thinking about the trip we took last year. Missing the ocean.</p>",
                mood: "Nostalgic",
                moodColor: "#3b82f6",
                tags: ["Memory"],
                readTime: "2 min read"
            }
        ];

        let addedCount = 0;
        demoEntries.forEach(demo => {
            // Only add if ID doesn't exist
            if (!currentEntries.find(e => e.id === demo.id)) {
                currentEntries.push(demo);
                addedCount++;
            }
        });

        if (addedCount > 0) {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(currentEntries));
            this.calculateAndSaveStats();
            console.log(`DiaryManager: Seeded ${addedCount} new demo entries.`);
        }
    }
};

// Expose globally
window.DiaryManager = DiaryManager;

// Auto-seed on load if empty
document.addEventListener('DOMContentLoaded', () => {
    DiaryManager.seedData();
    DiaryManager.loadUserProfile();
});
