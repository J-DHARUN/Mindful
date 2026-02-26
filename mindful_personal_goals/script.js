console.log("Mindful Goals Script Loaded");
document.addEventListener('DOMContentLoaded', () => {
    try {
        loadGoals();
        setupEventListeners();
        console.log("Goals Page: Diary Manager Active:", window.DiaryManager ? "Yes" : "No");
    } catch (e) {
        console.error("Error initializing goals:", e);
    }
});

// Data Management
function getGoals() {
    try {
        const stored = localStorage.getItem('mindful_goals');
        let goals = JSON.parse(stored || '[]');

        if (!Array.isArray(goals)) return [];

        // Data Migration: Ensure all goals have a valid type and required fields
        goals = goals.map(g => {
            if (!g.type) {
                // Legacy Goal detected. Convert to Numeric Default.
                return {
                    ...g,
                    type: 'numeric',
                    currentValue: g.progress ? (g.progress / 100) * 100 : 0, // Approx mapping
                    targetValue: 100,
                    unit: 'Percent',
                    streak: 0,
                    lastCheckIn: null,
                    deadline: null
                };
            }
            return g;
        });

        return goals;
    } catch (e) {
        console.warn("Data corruption detected.", e);
        return [];
    }
}

function saveGoals(goals) {
    try {
        localStorage.setItem('mindful_goals', JSON.stringify(goals));
        renderGoals();
    } catch (e) {
        console.error("Failed to save goals:", e);
        alert("Failed to save. Storage might be full.");
    }
}

function addGoal(goalData) {
    const goals = getGoals();

    // Normalize Data based on Type
    const newGoal = {
        id: Date.now(),
        createdAt: new Date().toISOString(),
        title: goalData.title,
        category: goalData.category,
        icon: goalData.icon,
        description: goalData.description,
        type: goalData.type, // 'numeric', 'habit', 'deadline'

        // Type Specifics
        currentValue: 0,
        targetValue: parseFloat(goalData.targetValue) || 100,
        unit: goalData.unit || 'Units',
        deadline: goalData.deadline || null,
        streak: 0,
        lastCheckIn: null,
    };

    goals.push(newGoal);
    saveGoals(goals);
}

function updateGoalValue(id, value) {
    const goals = getGoals();
    const goal = goals.find(g => g.id === id);
    if (!goal) return;

    if (goal.type === 'numeric') {
        goal.currentValue = parseFloat(value);
    } else if (goal.type === 'habit') {
        const today = new Date().toDateString();
        // If checking in today and it wasn't done yet, inc streak
        // If unchecking, dec streak (if implemented). For now, assume forward only.
        if (value === true && goal.lastCheckIn !== today) {
            goal.streak++;
            goal.lastCheckIn = today;
            goal.currentValue = goal.streak; // visual parity
        }
    }

    saveGoals(goals);
}

function deleteGoal(id) {
    const modal = document.getElementById('delete-modal');
    const hiddenId = document.getElementById('delete-goal-id');
    if (modal && hiddenId) {
        hiddenId.value = id;
        modal.classList.remove('hidden');
        requestAnimationFrame(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('div').classList.remove('scale-95');
        });
    }
}

function confirmDelete() {
    const id = parseInt(document.getElementById('delete-goal-id').value);
    if (id) {
        const goals = getGoals().filter(g => g.id !== id);
        saveGoals(goals);
    }
    closeDeleteModal();
}

function closeDeleteModal() {
    const modal = document.getElementById('delete-modal');
    if (!modal) return;
    modal.classList.add('opacity-0');
    modal.querySelector('div').classList.add('scale-95');
    setTimeout(() => modal.classList.add('hidden'), 300);
}

// Helpers
function escapeHtml(text) {
    if (typeof text !== 'string') return text || '';
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function getDaysLeft(dateString) {
    if (!dateString) return 0;
    const diff = new Date(dateString) - new Date();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// UI Rendering
function renderGoals() {
    const container = document.getElementById('goals-container');
    if (!container) return;

    try {
        container.innerHTML = '';
        const goals = getGoals();

        if (goals.length === 0) {
            // Optional empty state
        }

        goals.forEach(goal => {
            const card = document.createElement('div');
            card.className = "group bg-mindful-card rounded-xl p-6 border border-mindful-border hover:border-mindful-accent/30 shadow-sm hover:shadow-xl hover:shadow-mindful-accent/5 transition-all duration-300 relative overflow-hidden flex flex-col h-full animate-fade-in-up";

            // Logic for Display
            let progressPercent = 0;
            let statusText = "";
            let progressLabel = "";

            if (goal.type === 'numeric') {
                const target = goal.targetValue || 100;
                progressPercent = Math.min(100, (goal.currentValue / target) * 100);
                statusText = `${goal.currentValue} / ${target} ${escapeHtml(goal.unit)}`;
                progressLabel = `${Math.round(progressPercent)}%`;
            } else if (goal.type === 'habit') {
                const today = new Date().toDateString();
                const isDoneToday = goal.lastCheckIn === today;
                progressPercent = isDoneToday ? 100 : 0;
                statusText = `${goal.streak} Day Streak`;
                progressLabel = isDoneToday ? "Done Today" : "Not done yet";
            } else if (goal.type === 'deadline') {
                const days = getDaysLeft(goal.deadline);
                progressPercent = days < 0 ? 100 : Math.max(0, 100 - (days * 2));
                statusText = days < 0 ? "Expired" : `${days} Days Left`;
                progressLabel = new Date(goal.deadline).toLocaleDateString();
            }

            // Safe Strings
            const progressColor = progressPercent >= 100 ? 'emerald-500' : 'mindful-accent';
            const safeTitle = escapeHtml(goal.title);
            const safeDesc = escapeHtml(goal.description);
            const safeIcon = escapeHtml(goal.icon) || 'star';
            const safeCategory = escapeHtml(goal.category);

            card.innerHTML = `
                <div class="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button onclick="deleteGoal(${goal.id})" class="text-mindful-text/40 hover:text-red-400 transition-colors p-1">
                        <span class="material-icons-round">delete_outline</span>
                    </button>
                </div>
                <div class="mb-6">
                    <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-${progressColor}/10 text-${progressColor} text-xs font-semibold uppercase tracking-wider mb-4">
                        <span class="material-icons-round text-sm">${safeIcon}</span>
                        ${safeCategory}
                    </div>
                    <h3 class="text-3xl font-serif text-mindful-text mb-2 leading-tight break-words min-h-[4rem]">${safeTitle}</h3>
                    <p class="text-mindful-text/60 text-sm leading-relaxed break-words line-clamp-3">
                        ${safeDesc}
                    </p>
                </div>
                <div class="mt-auto">
                    <div class="flex items-end justify-between mb-2">
                        <span class="text-2xl font-bold text-${progressColor}">${statusText}</span>
                    </div>
                    
                    <!-- Progress Bar -->
                    <div class="h-2 w-full bg-white/5 rounded-full overflow-hidden cursor-pointer group/progress relative" onclick="openProgressModal(${goal.id})">
                         <div class="absolute inset-0 bg-white/5 opacity-0 group-hover/progress:opacity-100 transition-opacity"></div>
                        <div class="h-full bg-gradient-to-r from-${progressColor} to-mindful-bronze rounded-full transition-all duration-500"
                            style="width: ${progressPercent}%"></div>
                    </div>

                    <div class="mt-4 pt-4 border-t border-dashed border-mindful-border flex items-start gap-2">
                        <span class="material-icons-round text-mindful-accent text-sm mt-0.5">edit</span>
                        <button onclick="openProgressModal(${goal.id})" class="text-xs text-mindful-text/40 italic hover:text-mindful-accent text-left">
                            Update Progress
                        </button>
                    </div>
                </div>
            `;
            container.appendChild(card);
        });

        // Add "Add New" Button
        const addCard = document.createElement('button');
        addCard.onclick = openAddModal;
        addCard.className = "group min-h-[300px] rounded-xl border-2 border-dashed border-mindful-accent/20 hover:border-mindful-accent/50 bg-mindful-accent/5 hover:bg-mindful-accent/10 flex flex-col items-center justify-center gap-4 transition-all duration-300 h-full cursor-pointer w-full text-center";
        addCard.innerHTML = `
            <div class="w-16 h-16 rounded-full bg-mindful-accent/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <span class="material-icons-round text-3xl text-mindful-accent">add</span>
            </div>
            <span class="text-lg font-serif font-medium text-mindful-accent group-hover:text-mindful-accent-dark transition-colors">Add New Goal</span>
        `;
        container.appendChild(addCard);

    } catch (e) {
        console.error("Render failed", e);
        container.innerHTML = `<div class="p-4 text-red-400">Error: ${e.message} <br><button onclick="localStorage.removeItem('mindful_goals');location.reload()">Reset Data (Fixes Corruption)</button></div>`;
    }
}

function loadGoals() {
    renderGoals();
}

// Modal Logic
function openAddModal() {
    const modal = document.getElementById('add-goal-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    requestAnimationFrame(() => {
        modal.classList.remove('opacity-0');
        modal.querySelector('div').classList.remove('scale-95');
    });
}

function closeAddModal() {
    const modal = document.getElementById('add-goal-modal');
    if (!modal) return;
    modal.classList.add('opacity-0');
    modal.querySelector('div').classList.add('scale-95');
    setTimeout(() => modal.classList.add('hidden'), 300);
}

function openProgressModal(id) {
    const goals = getGoals();
    const goal = goals.find(g => g.id === id);
    if (!goal) return;

    const modal = document.getElementById('progress-modal');
    const title = document.getElementById('progress-title');
    const desc = document.getElementById('progress-desc');
    const container = document.getElementById('progress-input-container');
    const hiddenId = document.getElementById('progress-goal-id');

    if (hiddenId) hiddenId.value = id;
    if (title) title.textContent = `Update: ${goal.title}`;

    if (!container) return;

    // Dynamic Form Content
    if (goal.type === 'numeric') {
        if (desc) desc.textContent = `Current: ${goal.currentValue} / ${goal.targetValue} ${goal.unit}`;
        container.innerHTML = `
            <div>
                <label class="block text-xs font-bold text-mindful-text/60 uppercase tracking-wider mb-1">New Value</label>
                <input type="number" name="value" value="${goal.currentValue}" class="w-full bg-mindful-bg border border-mindful-border rounded-lg px-4 py-2 text-mindful-text focus:outline-none focus:border-mindful-accent text-center text-lg font-bold">
            </div>
        `;
    } else if (goal.type === 'habit') {
        const today = new Date().toDateString();
        const isDone = goal.lastCheckIn === today;
        if (desc) desc.textContent = `Current Streak: ${goal.streak} Days`;
        container.innerHTML = `
            <div class="flex justify-center py-4">
                <label class="cursor-pointer flex items-center gap-3 p-4 bg-white/5 rounded-xl border border-mindful-border hover:border-emerald-500 transition-colors">
                    <input type="checkbox" name="habitCheck" class="w-6 h-6 rounded border-gray-600 text-emerald-500 focus:ring-emerald-500" ${isDone ? 'checked disabled' : ''}>
                    <span class="text-lg font-medium ${isDone ? 'text-emerald-500' : 'text-mindful-text'}">
                        ${isDone ? 'Completed Today!' : 'Mark Complete for Today'}
                    </span>
                </label>
            </div>
        `;
    } else {
        if (desc) desc.textContent = "";
        container.innerHTML = `<p class="text-center italic text-mindful-text/40">No progress to track for pure deadlines.</p>`;
    }

    modal.classList.remove('hidden');
    requestAnimationFrame(() => {
        modal.classList.remove('opacity-0');
        modal.querySelector('div').classList.remove('scale-95');
    });
}

function closeProgressModal() {
    const modal = document.getElementById('progress-modal');
    if (!modal) return;
    modal.classList.add('opacity-0');
    modal.querySelector('div').classList.add('scale-95');
    setTimeout(() => modal.classList.add('hidden'), 300);
}


// AI Assistant Logic (Clean Implementation)
const AICoach = {
    modal: null,
    input: null,
    history: null,
    sendBtn: null,

    init() {
        this.modal = document.getElementById('ai-assistant-modal');
        this.input = document.getElementById('ai-user-input');
        this.history = document.getElementById('ai-chat-history');
        this.sendBtn = document.querySelector('#ai-chat-form button');

        this.loadHistory();
        this.setupListeners();
    },

    getStorageKey() {
        const today = new Date().toISOString().split('T')[0];
        return `mindful_chat_${today}`;
    },

    saveHistory() {
        if (!this.history) return;
        const messages = [];
        // Select all message bubbles
        const bubbles = this.history.querySelectorAll('.bg-mindful-card, .bg-mindful-accent');

        bubbles.forEach(bubble => {
            // Ignore "Thinking..." or error temporary messages if needed, but errors might be worth saving? 
            // Actually, "Thinking..." is usually removed. If it's there, don't save it.
            if (bubble.innerText === 'Thinking...') return;

            const isAi = bubble.classList.contains('bg-mindful-card');
            messages.push({
                text: bubble.innerHTML, // Save HTML to preserve formatting like <br>
                sender: isAi ? 'ai' : 'user'
            });
        });

        localStorage.setItem(this.getStorageKey(), JSON.stringify(messages));
    },

    loadHistory() {
        const key = this.getStorageKey();
        const stored = localStorage.getItem(key);
        if (!stored) return;

        try {
            const messages = JSON.parse(stored);
            if (Array.isArray(messages)) {
                messages.forEach(msg => this.appendMessage(msg.text, msg.sender, false, false)); // false = not loading, false = don't save (prevent loop)
            }
        } catch (e) {
            console.error("Failed to load chat history", e);
        }
    },

    setupListeners() {
        // Global Open Button
        const openBtn = document.getElementById('ai-open-btn');
        if (openBtn) {
            openBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.open();
            });
        }

        // Global Close (Window Click)
        window.addEventListener('click', (e) => {
            if (e.target === this.modal) this.close();
        });

        // Chat Form Submission
        const form = document.getElementById('ai-chat-form');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleSend();
            });
        }

        // Explicit Enter Key
        if (this.input) {
            this.input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.handleSend();
                }
            });
        }

        // Explicit Send Button Click
        if (this.sendBtn) {
            this.sendBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleSend();
            });
        }
        // Fullscreen Toggle
        const fsBtn = document.getElementById('ai-fullscreen-btn');
        if (fsBtn) {
            fsBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.toggleFullScreen();
            });
        }

        // Delete Chat
        const delBtn = document.getElementById('ai-delete-chat-btn');
        if (delBtn) {
            delBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.promptDelete();
            });
        }

        // Bind Custom Delete Modal Buttons
        const confirmBtn = document.getElementById('ai-confirm-delete-btn');
        const cancelBtn = document.getElementById('ai-cancel-delete-btn');

        if (confirmBtn) {
            confirmBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.deleteHistory();
                this.closeDeleteModal();
            });
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeDeleteModal();
            });
        }
    },

    promptDelete() {
        const modal = document.getElementById('ai-delete-modal');
        if (!modal) return;
        modal.classList.remove('hidden');
        requestAnimationFrame(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('div').classList.remove('scale-95');
        });
    },

    closeDeleteModal() {
        const modal = document.getElementById('ai-delete-modal');
        if (!modal) return;
        modal.classList.add('opacity-0');
        modal.querySelector('div').classList.add('scale-95');
        setTimeout(() => modal.classList.add('hidden'), 300);
    },

    toggleFullScreen() {
        if (!this.modal) return;
        const container = this.modal.querySelector('div');
        const icon = document.querySelector('#ai-fullscreen-btn span');

        this.modal.classList.toggle('p-0');
        container.classList.toggle('max-w-2xl');
        container.classList.toggle('rounded-2xl');
        container.classList.toggle('h-full');
        container.classList.toggle('max-h-[80vh]');
        container.classList.toggle('w-full');
        container.classList.toggle('fixed');
        container.classList.toggle('inset-0');
        container.classList.toggle('m-0');

        // Better Fullscreen classes
        const isFull = container.classList.contains('fixed');
        if (isFull) {
            container.className = "bg-surface-dark w-full h-full fixed inset-0 z-50 flex flex-col";
            if (icon) icon.textContent = 'close_fullscreen';
        } else {
            container.className = "bg-surface-dark w-full max-w-2xl rounded-2xl border border-mindful-border shadow-2xl transform scale-100 transition-transform duration-300 overflow-hidden mx-4 flex flex-col max-h-[80vh]";
            if (icon) icon.textContent = 'open_in_full';
        }
    },

    deleteHistory() {
        if (!this.history) return;

        // Clear Storage
        localStorage.removeItem(this.getStorageKey());

        // Clear UI
        this.history.innerHTML = '';

        // Add System Message
        this.appendMessage('Chat history cleared.', 'ai', false, false);
    },

    open() {
        if (!this.modal) return;
        this.modal.classList.remove('hidden');
        requestAnimationFrame(() => {
            this.modal.classList.remove('opacity-0');
            this.modal.querySelector('div').classList.remove('scale-95');
        });

        // Input Reset
        if (this.input) {
            this.input.disabled = false;
            this.input.focus();
        }
        if (this.sendBtn) this.sendBtn.disabled = false;
    },

    close() {
        if (!this.modal) return;
        this.modal.classList.add('opacity-0');
        this.modal.querySelector('div').classList.add('scale-95');
        setTimeout(() => this.modal.classList.add('hidden'), 300);
    },

    appendMessage(text, sender, isLoading = false, shouldSave = true) {
        if (!this.history) return null;

        const div = document.createElement('div');
        // Prevent ID collision by adding random suffix
        const id = 'msg-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
        div.id = id;

        const isAi = sender === 'ai';
        div.className = "flex gap-4 animate-fade-in-up" + (isAi ? "" : " justify-end");

        const avatar = isAi
            ? `<div class="w-8 h-8 rounded-full bg-mindful-accent/10 flex-shrink-0 flex items-center justify-center"><span class="material-icons-round text-sm text-mindful-accent">smart_toy</span></div>`
            : `<div class="w-8 h-8 rounded-full bg-mindful-card border border-mindful-border flex-shrink-0 flex items-center justify-center"><span class="material-icons-round text-sm text-mindful-text/60">person</span></div>`;

        const bubbleClass = isAi
            ? "bg-mindful-card border border-mindful-border rounded-2xl rounded-tl-none p-4 text-mindful-text/80 text-sm leading-relaxed"
            : "bg-mindful-accent text-background-dark rounded-2xl rounded-tr-none p-4 text-sm font-medium leading-relaxed max-w-[80%]";

        const content = isLoading ? `<span class="animate-pulse">Thinking...</span>` : text;

        div.innerHTML = `${isAi ? avatar : ''}<div class="${bubbleClass}">${content}</div>${!isAi ? avatar : ''}`;

        this.history.appendChild(div);
        this.history.scrollTop = this.history.scrollHeight;

        if (shouldSave && !isLoading) this.saveHistory();

        return id;
    },

    async handleSend() {
        if (!this.input || !this.input.value.trim()) return;

        const prompt = this.input.value.trim();
        this.input.value = '';
        this.input.disabled = true;
        if (this.sendBtn) this.sendBtn.disabled = true;

        // User Message
        this.appendMessage(prompt, 'user');

        // AI Loading
        const loadingId = this.appendMessage("Thinking...", 'ai', true);

        // Prepare Context
        const contextPrompt = this.injectContext(prompt);

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 90000); // 90s timeout (increased for local LLM)

            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: contextPrompt }),
                signal: controller.signal
            });
            clearTimeout(timeoutId);


            const data = await response.json();

            // Remove Loader - Robust Cleanup
            const loader = document.getElementById(loadingId);
            if (loader) loader.remove();

            // Safety: Remove ANY remaining "Thinking..." bubbles
            const history = document.getElementById('ai-chat-history');
            if (history) {
                const loaders = history.querySelectorAll('.animate-pulse');
                loaders.forEach(el => {
                    const bubble = el.closest('.flex');
                    if (bubble) bubble.remove();
                });
            }

            if (data.error) {
                this.appendMessage(`Error: ${data.error}`, 'ai');
            } else {
                const formatted = (data.response || "").replace(/\n/g, "<br>");
                this.appendMessage(formatted, 'ai');
                this.saveHistory(); // Ensure saved after response
            }

        } catch (e) {
            const loader = document.getElementById(loadingId);
            if (loader) loader.remove();

            let msg = "Sorry, I couldn't connect to the server.";
            if (e.name === 'AbortError') {
                msg = "The request timed out. The Brain is taking too long to respond.";
            } else {
                msg = "Connection Error: Is the server running? (Try running `python start_server.py`)";
            }

            this.appendMessage(msg, 'ai');
            // Don't save error messages to history to avoid clutter
        } finally {
            this.input.disabled = false;
            if (this.sendBtn) this.sendBtn.disabled = false;
            this.input.focus();
        }
    },

    injectContext(prompt) {
        try {
            const goals = getGoals();
            const goalContext = (goals && goals.length > 0)
                ? goals.map(g => `- ${g.title} (${g.currentValue}/${g.targetValue} ${g.unit})`).join('\n')
                : "No active goals currently.";

            // System Prompt Engineering
            return `
You are a wise, empathetic, and motivating AI Life Coach for a "Mindful Personal Goals" app.
Your goal is to help the user achieve their personal goals with actionable advice and encouragement.

**User's Current Goals:**
${goalContext}

**User's Question:**
${prompt}

**Instructions:**
1.  **Analyze the Request**:
    *   If the user says "Hi", "Thanks", or a short remark: Be **very brief** (1-2 sentences). Warm and polite.
    *   If the user asks for advice, a plan, or help: Be **detailed** and structured. Use bullet points.
2.  **Be Specific**: Reference the user's specific goals in your answer.
3.  **Be Action-Oriented**: Always suggest one small, immediate step they can take.
4.  **Tone**: Warm, encouraging, but practical. Avoid generic platitudes.
`.trim();
        } catch (e) {
            console.warn("Context injection failed", e);
            return prompt;
        }
    }
};

// Event Listeners & UI Logic
function setupEventListeners() {
    // Add Goal Modal
    const addModal = document.getElementById('add-goal-modal');
    if (addModal) {
        window.addEventListener('click', (e) => {
            if (e.target === addModal) closeAddModal();
        });
    }

    const addForm = document.getElementById('add-goal-form');
    if (addForm) {
        addForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(addForm);
            const goalData = Object.fromEntries(formData.entries());

            // Handle Icon Selection (if custom logic needed, but default radio usually works)
            // Here assuming simple radio or select. 
            // If the UI is complex for icons, we might need more logic. 
            // For now, preserving existing 'icon' input.

            addGoal(goalData);
            closeAddModal();
            addForm.reset();
            // Reset UI state
            toggleGoalInputs();
        });
    }

    // Progress Modal
    const progModal = document.getElementById('progress-modal');
    if (progModal) {
        window.addEventListener('click', (e) => {
            if (e.target === progModal) closeProgressModal();
        });
    }

    const progForm = document.getElementById('progress-form');
    if (progForm) {
        progForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = parseInt(document.getElementById('progress-goal-id').value);
            const formData = new FormData(progForm);

            let value;
            // Check for habit checkbox
            if (formData.has('habitCheck')) {
                value = true;
            } else {
                value = formData.get('value');
            }

            if (id) {
                updateGoalValue(id, value);
                closeProgressModal();
            }
        });
    }
}

function toggleGoalInputs() {
    const type = document.querySelector('input[name="type"]:checked')?.value;
    const numeric = document.getElementById('input-numeric');
    const deadline = document.getElementById('input-deadline');
    const habit = document.getElementById('input-habit');

    if (!numeric || !deadline || !habit) return;

    if (type === 'numeric') {
        numeric.classList.remove('hidden');
        numeric.classList.add('grid');
        deadline.classList.add('hidden');
        habit.classList.add('hidden');
    } else if (type === 'deadline') {
        numeric.classList.add('hidden');
        numeric.classList.remove('grid');
        deadline.classList.remove('hidden');
        habit.classList.add('hidden');
    } else {
        numeric.classList.add('hidden');
        numeric.classList.remove('grid');
        deadline.classList.add('hidden');
        habit.classList.remove('hidden');
    }
}

// Ensure global access for HTML attributes
window.toggleGoalInputs = toggleGoalInputs;

// Initialize on Load
document.addEventListener('DOMContentLoaded', () => {
    AICoach.init();

    // Global Access (Legacy Support)
    window.openAIModal = () => AICoach.open();
    window.closeAIModal = () => AICoach.close();
});
