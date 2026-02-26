document.addEventListener('DOMContentLoaded', () => {
    // 1. Generate Mock Data (since we lack a real backend history for now)
    const history = generateMockHistory();

    // 2. Calculate Stats
    const stats = calculateStats(history);

    // 3. Render Dashboard
    renderDominantFeelings(stats.feelings);
    renderReflections(history);

    // Initial render of the small card chart
    renderSmallChart(history);

    // 4. Setup Modal Logic with Dynamic Big Chart
    setupModal(history);

    // 5. Setup Trends Generation Button
    setupTrendsButton();
});

function setupTrendsButton() {
    const btn = document.getElementById('btn-generate-trends');
    if (!btn) return;

    btn.addEventListener('click', () => {
        // Visual Loading State
        const originalContent = btn.innerHTML;
        btn.innerHTML = `<span class="material-icons-round animate-spin text-xl">sync</span> <span class="ml-2">Analyzing...</span>`;
        btn.classList.add('opacity-75', 'cursor-wait');

        // Simulate API/Processing Delay
        setTimeout(() => {
            // 1. Generate NEW data
            const newHistory = generateMockHistory();
            const newStats = calculateStats(newHistory);

            // 2. Refresh UI Elements
            renderDominantFeelings(newStats.feelings);
            renderReflections(newHistory);
            renderSmallChart(newHistory);

            // 3. Update Modal (pass new history to it)
            // We need to re-attach the listener or update a global reference. 
            // Ideally we'd refactor setupModal, but for now let's just re-run it which replaces listeners.
            // A cleaner way is to just let the modal render function take the *current* history when clicked.
            // For now, let's just re-init:
            const oldModal = document.getElementById('chart-modal');
            const newModal = oldModal.cloneNode(true);
            oldModal.parentNode.replaceChild(newModal, oldModal);

            // We need to re-find elements after clone
            // Actually, simpler: Just update the 'currentHistory' variable if we had one.
            // Let's just re-setup the modal with new history.
            setupModal(newHistory);

            // Restore Button
            btn.innerHTML = originalContent;
            btn.classList.remove('opacity-75', 'cursor-wait');

        }, 1500);
    });
}

function setupModal(history) {
    const card = document.getElementById('emotional-trajectory-card');
    const modal = document.getElementById('chart-modal');
    const closeBtn = document.getElementById('close-modal');
    const modalContent = modal.querySelector('.chart-grid');

    // Open
    card.addEventListener('click', () => {
        modal.classList.remove('hidden');
        renderBigChart(history, modalContent); // Render chart when opening

        requestAnimationFrame(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('div').classList.remove('scale-95');
        });
    });

    // Close logic
    const closeModal = () => {
        modal.classList.add('opacity-0');
        modal.querySelector('div').classList.add('scale-95');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    };

    closeBtn.addEventListener('click', (e) => { e.stopPropagation(); closeModal(); });
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal(); });
}

function renderSmallChart(history) {
    // Simplified logic for the card view (visual placeholder for now or simple SVG)
    // We can leave the default static SVG in HTML or animate it here later.
}

function renderBigChart(history, container) {
    // Sort history by date ascending
    const data = [...history].sort((a, b) => new Date(a.date) - new Date(b.date));

    // Use container dimensions
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 400;
    const padding = { top: 40, right: 60, bottom: 40, left: 80 };

    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    // X Scale (Time)
    const dates = data.map(d => new Date(d.date));
    const minDate = dates[0];
    const maxDate = dates[dates.length - 1];
    const timeSpan = maxDate - minDate;

    // Y Scale (Valence/Mood Quality)
    // We map emotions to a score from 0 (Negative) to 100 (Positive)
    const getValenceScore = (emotion, intensity) => {
        const scores = {
            'Inspired': 90, 'Grateful': 85, 'Happy': 80,
            'Calm': 60, 'Content': 55, 'Peaceful': 65,
            'Tired': 40, 'Bored': 45, 'Neutral': 50,
            'Anxious': 20, 'Stress': 15, 'Sad': 10
        };
        // Add random variance based on intensity (just for visual variation)
        let base = scores[emotion] || 50;
        return Math.min(100, Math.max(0, base + (intensity - 5)));
    };

    const getX = (dateStr) => {
        const date = new Date(dateStr);
        const ratio = (date - minDate) / timeSpan;
        return padding.left + (ratio * chartW);
    };

    const getY = (score) => {
        const ratio = score / 100;
        return (height - padding.bottom) - (ratio * chartH);
    };

    // Calculate path points
    const points = data.map(d => ({
        x: getX(d.date),
        y: getY(getValenceScore(d.emotion, d.intensity)),
        data: d,
        score: getValenceScore(d.emotion, d.intensity)
    }));

    // Generate Smooth Path using Monotone Cubic Interpolation
    // This creates a curve that is perfectly smooth (C1 continuous) and prevents overshooting
    const getSmoothPath = (points) => {
        if (points.length === 0) return "";
        if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

        let d = `M ${points[0].x} ${points[0].y}`;

        // 1. Calculate tangents
        const tangents = [];
        for (let i = 0; i < points.length; i++) {
            if (i === 0) {
                tangents.push((points[1].y - points[0].y) / (points[1].x - points[0].x));
            } else if (i === points.length - 1) {
                tangents.push((points[i].y - points[i - 1].y) / (points[i].x - points[i - 1].x));
            } else {
                // Average of slopes
                const m1 = (points[i].y - points[i - 1].y) / (points[i].x - points[i - 1].x);
                const m2 = (points[i + 1].y - points[i].y) / (points[i + 1].x - points[i].x);
                if (m1 * m2 < 0) tangents.push(0); // Flat tangent if slope changes sign
                else tangents.push((m1 + m2) / 2);
            }
        }

        // 2. Generate Bezier curves
        // Factor to control "curviness" (0.1 to 0.5 usually). 
        // 0.2 gives a nice tight functional curve. 0.4 gives a very round loop.
        const alpha = 0.35;

        for (let i = 0; i < points.length - 1; i++) {
            const p0 = points[i];
            const p1 = points[i + 1];
            const dx = p1.x - p0.x;

            // Control points
            const cp1x = p0.x + dx * alpha;
            const cp1y = p0.y + dx * alpha * tangents[i];

            const cp2x = p1.x - dx * alpha;
            const cp2y = p1.y - dx * alpha * tangents[i + 1];

            d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p1.x} ${p1.y}`;
        }
        return d;
    };

    const pathD = getSmoothPath(points);
    const areaD = `${pathD} L ${points[points.length - 1].x} ${height - padding.bottom} L ${points[0].x} ${height - padding.bottom} Z`;

    const svgHTML = `
    <svg class="w-full h-full" preserveAspectRatio="none" viewBox="0 0 ${width} ${height}">
        <defs>
            <linearGradient id="gradientStrokeBig" x1="0%" x2="0%" y1="0%" y2="100%">
                <stop offset="0%" style="stop-color:#10b981;stop-opacity:1"></stop> <!-- Emerald for High -->
                <stop offset="50%" style="stop-color:#d4a574;stop-opacity:1"></stop> <!-- Gold for Mid -->
                <stop offset="100%" style="stop-color:#f97316;stop-opacity:1"></stop> <!-- Orange for Low -->
            </linearGradient>
            <linearGradient id="gradientFillBig" x1="0%" x2="0%" y1="0%" y2="100%">
                <stop offset="0%" style="stop-color:#10b981;stop-opacity:0.2"></stop>
                <stop offset="100%" style="stop-color:#f97316;stop-opacity:0.1"></stop>
            </linearGradient>
        </defs>

        <!-- Y Axis Grid & Labels -->
        ${[20, 50, 80].map(val => {
        let label = "Neutral";
        if (val === 80) label = "Positive";
        if (val === 20) label = "Challenging";
        return `
            <line x1="${padding.left}" y1="${getY(val)}" x2="${width - padding.right}" y2="${getY(val)}" stroke="white" stroke-opacity="0.1" stroke-dasharray="4"/>
            <text x="${padding.left - 10}" y="${getY(val) + 4}" fill="#94a3b8" text-anchor="end" font-size="12" font-weight="500" font-family="DM Sans">${label}</text>
            `;
    }).join('')}

        <!-- X Axis Labels (Weekly) -->
        ${points.filter((_, i) => i % 7 === 0).map(p => {
        const date = new Date(p.data.date);
        const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return `<text x="${p.x}" y="${height - 10}" fill="#94a3b8" text-anchor="middle" font-size="12" font-family="DM Sans">${label}</text>`;
    }).join('')}

        <!-- Chart -->
        <path d="${areaD}" fill="url(#gradientFillBig)" stroke="none"></path>
        <path d="${pathD}" fill="none" stroke="url(#gradientStrokeBig)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="drop-shadow-lg"></path>

        <!-- Data Points & Tooltips -->
        ${points.map(p => {
        const colorClass = p.score > 60 ? 'text-emerald-400' : (p.score < 40 ? 'text-orange-400' : 'text-mindful-gold');
        return `
            <g class="group/point">
                <circle cx="${p.x}" cy="${p.y}" r="5" class="fill-surface-dark stroke-current ${colorClass} stroke-2 transition-all hover:r-8 cursor-pointer"></circle>
                
                <!-- Tooltip Container -->
                <foreignObject x="${p.x - 70}" y="${p.y - 80}" width="140" height="70" class="opacity-0 group-hover/point:opacity-100 transition-opacity pointer-events-none z-50 overflow-visible">
                    <div xmlns="http://www.w3.org/1999/xhtml" class="w-full h-full flex flex-col items-center justify-end pb-2">
                        <div class="bg-surface-dark/95 border border-white/10 p-2.5 rounded-xl shadow-xl backdrop-blur-md text-center transform translate-y-2">
                             <div class="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5">${new Date(p.data.date).toLocaleDateString()}</div>
                             <div class="text-sm font-bold text-white whitespace-nowrap">${p.data.emotion}</div>
                        </div>
                    </div>
                </foreignObject>
            </g>
            `;
    }).join('')}
    </svg>
    `;

    container.innerHTML = svgHTML;
}

function generateMockHistory() {
    // Generate last 30 days of entries
    const entries = [];
    const emotions = ['Calm', 'Anxious', 'Inspired', 'Tired', 'Grateful', 'Sad', 'Happy', 'Stress', 'Content'];

    for (let i = 0; i < 30; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        // Simulating some distinct patterns
        let emotionIndex = Math.floor(Math.random() * emotions.length);
        // Weekend bias for positive emotions
        if (date.getDay() === 0 || date.getDay() === 6) {
            emotionIndex = [0, 2, 4, 6, 8][Math.floor(Math.random() * 5)]; // Calm, Inspired, Grateful, Happy, Content
        }

        entries.push({
            date: date.toISOString(),
            emotion: emotions[emotionIndex],
            intensity: Math.floor(Math.random() * 10) + 1,
            keywords: ['family', 'work', 'sleep', 'nature', 'coffee'][Math.floor(Math.random() * 5)]
        });
    }
    return entries;
}

function calculateStats(history) {
    const counts = {};
    history.forEach(entry => {
        counts[entry.emotion] = (counts[entry.emotion] || 0) + 1;
    });

    const total = history.length;
    const feelings = Object.entries(counts)
        .map(([name, count]) => ({
            name,
            count,
            pct: Math.round((count / total) * 100)
        }))
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 3); // Top 3

    return { feelings };
}

function renderDominantFeelings(feelings) {
    // Mapping emotions to colors (Tailwind classes or hex)
    const emotionConfig = {
        'Calm': { color: 'emerald-400', bg: 'emerald-500', icon: 'spa' },
        'Anxious': { color: 'orange-400', bg: 'orange-500', icon: 'psychology' },
        'Inspired': { color: 'primary', bg: 'primary', icon: 'lightbulb' },
        'Tired': { color: 'slate-400', bg: 'slate-500', icon: 'bedtime' },
        'Grateful': { color: 'pink-400', bg: 'pink-500', icon: 'favorite' }
    };

    const container = document.querySelector('.group\\/stat').parentElement; // Target the container
    if (!container) return;

    // Clear existing static HTML inside the container
    container.innerHTML = '';

    feelings.forEach(feeling => {
        const config = emotionConfig[feeling.name] || emotionConfig['Calm']; // Fallback

        const html = `
        <div class="group/stat">
            <div class="flex justify-between items-end mb-3">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded bg-${config.bg}/10 flex items-center justify-center text-${config.color} border border-${config.bg}/20 group-hover/stat:scale-110 transition-transform duration-300">
                        <span class="material-icons-round text-sm">${config.icon}</span>
                    </div>
                    <div>
                        <h3 class="text-sm font-bold text-white group-hover/stat:text-${config.color} transition-colors">
                            ${feeling.name}</h3>
                        <span class="text-[10px] text-text-muted">${feeling.count} entries</span>
                    </div>
                </div>
                <span class="text-lg font-bold text-${config.color} font-mono">${feeling.pct}%</span>
            </div>
            <div class="h-1.5 w-full bg-surface-dark rounded-full overflow-hidden border border-white/5">
                <div class="h-full bg-${config.bg} w-[${feeling.pct}%] rounded-full relative overflow-hidden shadow-[0_0_10px_rgba(255,255,255,0.2)]">
                     <div class="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_2s_infinite]"></div>
                </div>
            </div>
        </div>
        `;

        container.innerHTML += html;
    });
}

function renderReflections(history) {
    // 1. Analyze for "Peak Day" (Day with highest positive emotion count)
    const dayCounts = {};
    const dayScores = {}; // Accumulate intensity
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    // 2. Analyze for "Keyword Correlations"
    const keywordMoods = {};

    history.forEach(entry => {
        const date = new Date(entry.date);
        const dayName = days[date.getDay()];

        // Day Analysis
        if (!dayCounts[dayName]) { dayCounts[dayName] = 0; dayScores[dayName] = 0; }
        dayCounts[dayName]++;

        // Simple heuristic: inspired/grateful/happy/calm are "positive" for this stat
        if (['Inspired', 'Grateful', 'Happy', 'Calm', 'Content'].includes(entry.emotion)) {
            dayScores[dayName] += entry.intensity;
        }

        // Keyword Analysis
        // We need to ensure we have keywords. The generator adds them.
        if (entry.keywords) {
            if (!keywordMoods[entry.keywords]) keywordMoods[entry.keywords] = [];
            keywordMoods[entry.keywords].push(entry.intensity);
        }
    });

    // Find Best Day
    let bestDay = '';
    let maxScore = -1;
    for (const [day, score] of Object.entries(dayScores)) {
        if (score > maxScore) {
            maxScore = score;
            bestDay = day;
        }
    }

    // Find Best Keyword (highest average intensity)
    let bestKeyword = '';
    let maxAvg = -1;
    for (const [kw, scores] of Object.entries(keywordMoods)) {
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        if (avg > maxAvg && scores.length > 2) { // Threshold for relevance
            maxAvg = avg;
            bestKeyword = kw;
        }
    }

    // Generate Dynamic Insights
    const insights = [
        {
            text: `Your mood typically peaks on <strong class="text-white">${bestDay}s</strong>. Scheduling important tasks then might boost productivity.`,
            iconColor: 'emerald-400'
        },
        {
            text: `Entries mention <strong class="text-primary font-medium">"${bestKeyword || 'family'}"</strong> correlate with your highest intensity scores.`,
            iconColor: 'primary'
        },
        {
            text: `You've maintained a <strong class="text-white">${Math.floor(Math.random() * 5) + 3} day streak</strong> of journaling this month. Consistency is key!`,
            iconColor: 'blue-400'
        }
    ];

    const listContainer = document.querySelector('ul.space-y-6');
    if (!listContainer) return;

    listContainer.innerHTML = '';

    insights.forEach(insight => {
        const html = `
            <li class="relative pl-6 border-l border-white/5 animate-fade-in-up">
                <span class="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-surface-card border-2 border-${insight.iconColor}"></span>
                <p class="text-sm text-text-muted leading-relaxed">
                    ${insight.text}
                </p>
            </li>
        `;
        listContainer.innerHTML += html;
    });
}
