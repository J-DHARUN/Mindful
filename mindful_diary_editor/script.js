document.addEventListener('DOMContentLoaded', () => {
    initializeEditor();
    setupAutoSave();
});

function initializeEditor() {
    // Update date in header
    const dateElement = document.getElementById('entry-date');
    if (dateElement) {
        const now = new Date();
        const options = { weekday: 'long', month: 'short', day: 'numeric' };
        dateElement.textContent = now.toLocaleDateString('en-US', options);
    }

    // Load draft if exists
    const titleInput = document.getElementById('entry-title');
    const contentDiv = document.getElementById('entry-content');

    const draft = JSON.parse(localStorage.getItem('current_draft'));

    if (draft) {
        if (titleInput) titleInput.value = draft.title || '';
        if (contentDiv) contentDiv.value = draft.content || '';
    } else {
        // Clear placeholder content if it's a fresh new entry
        if (titleInput) titleInput.value = '';
        if (contentDiv) {
            contentDiv.value = '';
        }
    }
}

function saveEntry() {
    const titleInput = document.getElementById('entry-title');
    const contentDiv = document.getElementById('entry-content');
    const statusElement = document.getElementById('save-status');

    const title = titleInput ? titleInput.value : '';
    const contentText = contentDiv ? contentDiv.value : ''; // Changed to value for textarea

    // Retrieve existing ID or create new one
    let draft = {};
    try {
        draft = JSON.parse(localStorage.getItem('current_draft') || '{}');
    } catch (e) { }

    const id = draft.id || Date.now().toString();
    const now = new Date();
    const dateStr = now.toISOString();

    const entry = {
        id,
        title,
        content: contentText, // Store raw text
        date: draft.date || dateStr, // Keep original date if editing
        timestamp: dateStr // Last modified
    };

    // 1. Save as Draft (for editor restoration)
    localStorage.setItem('current_draft', JSON.stringify(entry));

    // 2. Save to History (for Calendar/Timeline)
    try {
        const history = JSON.parse(localStorage.getItem('mindful_entries') || '[]');
        const index = history.findIndex(e => e.id === id);

        if (index >= 0) {
            history[index] = entry;
        } else {
            history.push(entry);
        }
        localStorage.setItem('mindful_entries', JSON.stringify(history));
    } catch (e) {
        console.error("Failed to save history:", e);
    }

    // 3. Update Status UI
    if (statusElement) {
        statusElement.innerHTML = `
            <span class="w-1.5 h-1.5 rounded-full bg-green-500"></span>
            Saved safely
        `;
    }
}

function setupAutoSave() {
    const titleInput = document.getElementById('entry-title');
    const contentDiv = document.getElementById('entry-content');
    const statusElement = document.getElementById('save-status');

    // Feature Button Listeners
    ['summarize', 'mood', 'sentiment', 'reflect', 'tags', 'highlights', 'improve', 'goals', 'trends'].forEach(feature => {
        const btn = document.getElementById(`btn-ai-${feature}`);
        if (btn) {
            btn.addEventListener('click', () => handleFeatureClick(feature));
        }
    });

    let timeoutId;

    const handleInput = () => {
        if (statusElement) {
            statusElement.innerHTML = `
                <span class="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse"></span>
                Saving...
            `;
        }

        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
            saveEntry();
            // analyzeEntry(); // Optional: keep auto-analysis or disable if using buttons
        }, 1500);
    };

    if (titleInput) titleInput.addEventListener('input', handleInput);
    if (contentDiv) contentDiv.addEventListener('input', handleInput);
    // Main Action Buttons
    const saveBtn = document.getElementById('btn-save-entry');
    const analyzeBtn = document.getElementById('btn-ai-analysis');

    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            saveEntry();
            // visual feedback
            const originalText = saveBtn.innerHTML;
            saveBtn.innerHTML = '<span class="material-icons-round text-lg">check</span> Saved!';
            setTimeout(() => saveBtn.innerHTML = originalText, 2000);
        });
    }

    if (analyzeBtn) {
        analyzeBtn.addEventListener('click', () => {
            // Default to sentiment or open the side panel
            handleFeatureClick('sentiment');
        });
    }
}

// Global state for current results
let currentFeature = 'sentiment'; // Default

function handleFeatureClick(feature) {
    currentFeature = feature;
    const container = document.getElementById('ai-results-container');

    // Update Button Visuals
    updateButtonStyles(feature);

    // Show Loading
    container.innerHTML = `
        <div class="flex flex-col items-center justify-center h-64 text-mindful-text-muted animate-pulse">
            <span class="material-icons-round text-4xl mb-4 text-mindful-gold">auto_awesome</span>
            <span>Analyzing ${feature}...</span>
        </div>
    `;

    // Simulate API Call
    setTimeout(() => {
        callAI(feature).then(data => {
            renderResult(feature, data);
        });
    }, 800);
}

function updateButtonStyles(activeFeature) {
    const features = ['summarize', 'mood', 'sentiment', 'reflect', 'tags', 'highlights', 'improve', 'goals', 'trends'];

    features.forEach(feature => {
        const btn = document.getElementById(`btn-ai-${feature}`);
        if (!btn) return;

        if (feature === activeFeature) {
            // Active Style
            btn.className = "p-2.5 rounded-xl bg-mindful-gold/10 text-mindful-gold border border-mindful-gold/20 shadow-inner flex items-center justify-center ring-1 ring-mindful-gold/20 transition-all";
        } else {
            // Inactive Style
            btn.className = "p-2.5 rounded-xl hover:bg-mindful-gold/10 text-mindful-text-muted hover:text-mindful-gold transition-all flex items-center justify-center border border-transparent";
        }
    });
}

async function callAI(feature) {
    const contentDiv = document.getElementById('entry-content');
    const text = contentDiv ? contentDiv.value : '';

    if (!text || text.trim().length < 10) {
        return { error: "Please write a bit more first." };
    }

    const prompt = getPromptForFeature(feature, text);

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout

        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: prompt }),
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        const data = await response.json();

        if (data.error) throw new Error(data.error);

        const aiText = data.response;

        // Parse JSON for structured features
        if (['mood', 'sentiment', 'reflect', 'tags', 'highlights', 'improve', 'goals', 'trends', 'summarize'].includes(feature)) {
            try {
                // Attempt to find JSON object in key-value textual response if model is chatty
                const jsonMatch = aiText.match(/\{[\s\S]*\}/);
                const jsonStr = jsonMatch ? jsonMatch[0] : aiText;
                return JSON.parse(jsonStr);
            } catch (e) {
                console.warn("Failed to parse AI JSON", e);
                // Fallback for simple text features. 
                // Ensure keys match what renderResult expects.
                if (feature === 'summarize') return { summary: aiText };
                if (feature === 'reflect') return { question: aiText };
                if (feature === 'improve') return { suggestion: aiText };
                if (feature === 'trends') return { trend: aiText };

                return { error: "AI response format error. Please try again." };
            }
        }

        return { response: aiText };

    } catch (e) {
        console.error("AI Call Failed", e);
        return { error: "Could not connect to AI. Is the server running?" };
    }
}

// Auto-resize textarea for Title
function setupAutoResize() {
    const titleInput = document.getElementById('entry-title');
    if (titleInput) {
        const resize = () => {
            titleInput.style.height = 'auto';
            titleInput.style.height = titleInput.scrollHeight + 'px';
        };
        titleInput.addEventListener('input', resize);
        // Initial resize
        setTimeout(resize, 0);
    }
}

// Add setupAutoResize to initialization
const originalInit = window.initializeEditor; // Safety if needed, but we can just call it in DOMContentLoaded
// Modifying DOMContentLoaded at top of file separately or assuming it runs.
// Let's rely on adding it to the event listener if we can find the top block, 
// OR just calling it here if this script loads last.
document.addEventListener('DOMContentLoaded', setupAutoResize);

function getPromptForFeature(feature, text) {
    const base = `You are a mindful diary assistant. Analyze the following journal entry:\n"${text}"\n\n`;

    switch (feature) {
        case 'summarize':
            return base + `Provide a compassionate summary in 1-2 sentences. Return strictly JSON: { "summary": "..." }`;
        case 'mood':
            return base + `Identify the mood shift. Return strictly JSON: { "mood": "Start -> End", "emoji": "Use 1 emoji", "color": "Hex color code matching mood" }`;
        case 'sentiment':
            return base + `Analyze emotional percentages (0-100). Return strictly JSON: { "anxiety": number, "calm": number, "connection": number }`;
        case 'reflect':
            return base + `Ask one deep, psychological reflection question based on this entry. Return strictly JSON: { "question": "..." }`;
        case 'tags':
            return base + `Suggest 5 relevant tags (1-2 words each). Return strictly JSON: { "tags": ["tag1", "tag2", ...] }`;
        case 'highlights':
            return base + `Extract 2 key meaningful sentences. Return strictly JSON: { "sentences": ["...", "..."] }`;
        case 'improve':
            return base + `Identify one sentence that could be more expressive and suggest a rewrite. Return strictly JSON: { "suggestion": "Try this: ..." }`;
        case 'goals':
            return base + `Identify any implicit or explicit goals/intentions. Return strictly JSON: { "goals": ["goal1", ...] }`;
        case 'trends':
            return base + `Analyze the emotional trend of this entry compared to a typical day. Return strictly JSON: { "trend": "One sentence observation..." }`;
        default:
            return base + "Analyze this.";
    }
}

function renderResult(feature, data) {
    const container = document.getElementById('ai-results-container');
    let html = '';

    const cardClass = "bg-mindful-surface rounded-2xl p-6 border border-white/5 shadow-sm animate-fade-in";

    switch (feature) {
        case 'summarize':
            html = `
                <div class="${cardClass}">
                    <h3 class="font-bold text-mindful-text mb-4 flex items-center gap-2"><span class="material-icons-round text-mindful-gold">short_text</span> Summary</h3>
                    <p class="text-mindful-text/90 leading-relaxed">${data.summary || data.response || "No summary available."}</p>
                </div>`;
            break;
        case 'tags':
            html = `
                <div class="${cardClass}">
                    <h3 class="font-bold text-mindful-text mb-4 flex items-center gap-2"><span class="material-icons-round text-mindful-gold">label</span> Suggested Tags</h3>
                    <div class="flex flex-wrap gap-2">
                        ${data.tags.map(tag => `<span class="px-3 py-1 bg-mindful-gold/10 text-mindful-gold rounded-full text-sm border border-mindful-gold/20 cursor-pointer hover:bg-mindful-gold/20 transition-colors">#${tag}</span>`).join('')}
                    </div>
                </div>`;
            break;
        case 'reflect':
            html = `
                <div class="${cardClass}">
                    <h3 class="font-bold text-mindful-text mb-4 flex items-center gap-2"><span class="material-icons-round text-mindful-gold">auto_awesome</span> Deepen Reflection</h3>
                    <p class="text-lg font-serif italic text-mindful-text mb-6">"${data.question}"</p>
                    <textarea class="w-full bg-black/20 rounded-xl border border-white/10 p-4 text-sm text-mindful-text placeholder-mindful-text-muted focus:border-mindful-gold/50 focus:ring-0 transition-all" rows="4" placeholder="Write your answer..."></textarea>
                </div>`;
            break;
        case 'highlights':
            html = `
                <div class="${cardClass}">
                    <h3 class="font-bold text-mindful-text mb-4 flex items-center gap-2"><span class="material-icons-round text-mindful-gold">highlight</span> Key Highlights</h3>
                    <ul class="space-y-3">
                        ${data.sentences.map(s => `<li class="flex gap-3 text-mindful-text/80 text-sm p-3 bg-white/5 rounded-lg border-l-2 border-mindful-gold">"${s}"</li>`).join('')}
                    </ul>
                </div>`;
            break;
        case 'goals':
            html = `
                <div class="${cardClass}">
                    <h3 class="font-bold text-mindful-text mb-4 flex items-center gap-2"><span class="material-icons-round text-mindful-gold">flag</span> Detected Goals</h3>
                    <ul class="space-y-2">
                        ${data.goals.map(g => `<li class="flex items-center gap-3 text-mindful-text text-sm"><span class="material-icons-round text-green-400 text-base">check_circle_outline</span> ${g}</li>`).join('')}
                    </ul>
                </div>`;
            break;
        case 'improve':
            html = `
                <div class="${cardClass}">
                    <h3 class="font-bold text-mindful-text mb-4 flex items-center gap-2"><span class="material-icons-round text-mindful-gold">tips_and_updates</span> Writing Coach</h3>
                    <div class="p-4 bg-mindful-gold/5 rounded-xl border border-mindful-gold/10">
                        <p class="text-xs uppercase tracking-wider text-mindful-gold font-bold mb-2">Suggestion</p>
                        <p class="text-sm text-mindful-text italic mb-3">"${data.suggestion}"</p>
                        <button class="text-xs bg-mindful-gold text-mindful-bg font-bold px-3 py-1.5 rounded-lg">Apply Suggestion</button>
                    </div>
                </div>`;
            break;
        case 'trends':
            html = `
                <div class="${cardClass}">
                    <h3 class="font-bold text-mindful-text mb-4 flex items-center gap-2"><span class="material-icons-round text-mindful-gold">insights</span> Weekly Trend</h3>
                    <p class="text-mindful-text/90 text-sm">${data.trend}</p>
                    <div class="mt-4 h-24 flex items-end gap-1">
                        <div class="h-[40%] w-full bg-white/5 rounded-t"></div>
                        <div class="h-[60%] w-full bg-white/5 rounded-t"></div>
                        <div class="h-[30%] w-full bg-white/5 rounded-t"></div>
                        <div class="h-[80%] w-full bg-mindful-gold rounded-t relative group"><span class="absolute -top-6 left-1/2 -translate-x-1/2 text-xs text-mindful-gold opacity-0 group-hover:opacity-100 transition-opacity">Today</span></div>
                        <div class="h-[50%] w-full bg-white/5 rounded-t"></div>
                    </div>
                </div>`;
            break;
        case 'sentiment':
        default:
            // Re-use the existing logic or just call analyzeEntry() if we kept it separate
            // For consistency in this new flow, let's render it fresh or rely on analyzeEntry logic
            // But since analyzeEntry() specifically targets IDs, we might want to just call that or rebuild the HTML here.
            // Let's rebuild HTML to match the specific "render" flow which is cleaner.
            html = `
                <div class="${cardClass}">
                    <div class="flex items-start justify-between mb-4">
                        <div>
                            <h3 class="font-bold text-mindful-text mb-1">Emotional Landscape</h3>
                            <p class="text-xs text-mindful-text-muted">Dynamic Analysis</p>
                        </div>
                        <div class="p-2 bg-mindful-gold/10 rounded-lg text-mindful-gold"><span class="material-icons-round text-xl">pie_chart</span></div>
                    </div>
                    <div class="space-y-4">
                        ${renderSentimentBar('Anxiety', data.anxiety, 'orange-400', 'mindful-gold')}
                        ${renderSentimentBar('Relief & Calm', data.calm, 'teal-400', 'teal-600')}
                        ${renderSentimentBar('Connection', data.connection, 'indigo-400', 'indigo-600')}
                    </div>
                </div>`;
            break;
    }

    container.innerHTML = html;
}

function renderSentimentBar(label, pct, fromColor, toColor) {
    return `
        <div>
            <div class="flex justify-between text-xs mb-1.5">
                <span class="font-medium text-mindful-text-muted">${label}</span>
                <span class="font-bold text-mindful-text">${pct}%</span>
            </div>
            <div class="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                <div class="h-full bg-gradient-to-r from-${fromColor} to-${toColor} w-[${pct}%] rounded-full transition-all duration-700"></div>
            </div>
        </div>
    `;
}

function analyzeEntry() {
    const contentDiv = document.getElementById('entry-content');
    const text = contentDiv ? contentDiv.value.toLowerCase() : '';

    // 1. Keyword Counting Strategy
    const keywords = {
        anxiety: [
            'stress', 'worry', 'anxious', 'deadline', 'tight', 'racing', 'fear', 'overwhelm', 'panic', 'nervous', 'whirlwind',
            'scared', 'afraid', 'uneasy', 'tense', 'pressure', 'burden', 'heavy', 'tired', 'exhausted', 'bad', 'hurt'
        ],
        calm: [
            'breathe', 'breath', 'still', 'calm', 'relax', 'peace', 'quiet', 'slow', 'pause', 'relief', 'exhale',
            'happy', 'good', 'great', 'content', 'joy', 'smile', 'light', 'ease', 'comfort', 'safe', 'okay'
        ],
        connection: [
            'friend', 'family', 'team', 'share', 'laugh', 'together', 'hug', 'support', 'love', 'connection', 'anchor',
            'kind', 'help', 'meet', 'talk', 'listen', 'understood', 'accepted', 'empathy', 'we', 'us'
        ]
    };

    let scores = { anxiety: 0, calm: 0, connection: 0 };

    // Simple counting - Removed word boundaries for broader matching (e.g., 'stressed' matches 'stress')
    for (const [category, words] of Object.entries(keywords)) {
        words.forEach(word => {
            const regex = new RegExp(word, 'gi');
            const matches = text.match(regex);
            if (matches) scores[category] += matches.length;
        });
    }

    // specific keyword weight adjustments can go here

    // 2. Calculate Percentages
    const totalScore = scores.anxiety + scores.calm + scores.connection;
    let percentages = { anxiety: 0, calm: 0, connection: 0 }; // Default zero

    if (totalScore > 0) {
        percentages.anxiety = Math.round((scores.anxiety / totalScore) * 100);
        percentages.calm = Math.round((scores.calm / totalScore) * 100);
        percentages.connection = Math.round((scores.connection / totalScore) * 100);
    }

    // 3. Update UI
    const updateBar = (type, pct) => {
        const bar = document.getElementById(`sentiment-${type}-bar`);
        const text = document.getElementById(`sentiment-${type}-pct`);
        if (bar) bar.style.width = `${pct}%`;
        if (text) text.innerText = `${pct}%`;
    };

    updateBar('anxiety', percentages.anxiety);
    updateBar('calm', percentages.calm);
    updateBar('connection', percentages.connection);

    // 4. Update Observation (Simple Logic)
    const observationEl = document.getElementById('dates-observation');
    if (observationEl) {
        let maxCategory = Object.keys(scores).reduce((a, b) => scores[a] > scores[b] ? a : b);

        // If no real data, keep it generic
        if (totalScore === 0) maxCategory = 'neutral';

        const observations = {
            anxiety: "It seems like you're carrying a lot of tension. Writing it down is the first step to releasing it.",
            calm: "You're finding moments of stillness. Holding onto these anchors can help sustain you.",
            connection: "Your focus on relationships is a powerful resource. Connection often brings the perspective we need.",
            neutral: "Keep writing to uncover patterns in your emotional landscape. Your words hold the key."
        };

        observationEl.innerText = observations[maxCategory];
    }
}
