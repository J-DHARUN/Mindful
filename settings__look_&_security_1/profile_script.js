document.addEventListener('DOMContentLoaded', () => {
    // Inputs
    const firstNameInput = document.getElementById('first-name');
    const lastNameInput = document.getElementById('last-name');
    const emailInput = document.getElementById('email');
    const bioInput = document.getElementById('bio');

    // Buttons & UI
    const saveBtn = document.getElementById('save-profile-btn');
    const discardBtn = document.getElementById('discard-btn');
    const unsavedBar = document.getElementById('unsaved-changes-bar');
    const uploadBtn = document.getElementById('upload-photo-btn');
    const removeBtn = document.getElementById('remove-photo-btn');
    const profileImgs = document.querySelectorAll('img[alt="User Profile"], img[alt="Profile Picture"], #profile-upload-img');

    // State
    const defaultData = {
        firstName: 'Elena',
        lastName: 'Gilbert',
        email: 'elena.g@mindful.ai',
        bio: 'Aspiring novelist and coffee enthusiast. I use this diary to keep track of my fleeting thoughts and vivid dreams.',
        profileImg: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDgDy8cQ2wrwfFvd2Uy3yxyxwn-gEtF5AJeuR0r-dXo-HXU2LLVMFxDy6rhv-wMByjwhCnS9PMllbDKUCTkzlGkv9erTAgcaJ7jP2TQKWY-QlJp1vqQszSJVLjJrJsUxE7yOf0GAgIDdscZF0nBH04yP01NK7Gz3UwY0-Ic8kt3kuJVEDPe0ORM_2Y7_99Sq2wDpaGWWs6bkUXj0ELJkQg6p0DYX4Uwl3NbE9lIWV5tzXB9IU2jRYJeGS52gAgMs-a3G_4JunWfkwo'
    };

    let initialValues = {};

    function loadProfileSettings() {
        const data = {
            firstName: localStorage.getItem('firstName') || defaultData.firstName,
            lastName: localStorage.getItem('lastName') || defaultData.lastName,
            email: localStorage.getItem('email') || defaultData.email,
            bio: localStorage.getItem('bio') || defaultData.bio,
            profileImg: localStorage.getItem('profileImg') || defaultData.profileImg
        };

        if (firstNameInput) firstNameInput.value = data.firstName;
        if (lastNameInput) lastNameInput.value = data.lastName;
        if (emailInput) emailInput.value = data.email;
        if (bioInput) bioInput.value = data.bio;

        updateProfileImages(data.profileImg);

        // Store initial for dirty check
        initialValues = { ...data };
        hideUnsavedBar();
    }

    function updateProfileImages(src) {
        // Update all profile images on the page (preview + sidebar)
        profileImgs.forEach(img => {
            img.src = src;
        });

        // Also update via global manager if available to catch sidebar elements
        if (window.DiaryManager && window.DiaryManager.loadUserProfile) {
            window.DiaryManager.loadUserProfile();
        }
    }

    function checkUnsavedChanges() {
        const current = {
            firstName: firstNameInput?.value || '',
            lastName: lastNameInput?.value || '',
            email: emailInput?.value || '',
            bio: bioInput?.value || ''
        };

        const hasChanges =
            current.firstName !== initialValues.firstName ||
            current.lastName !== initialValues.lastName ||
            current.email !== initialValues.email ||
            current.bio !== initialValues.bio;

        if (hasChanges) {
            showUnsavedBar();
        } else {
            hideUnsavedBar();
        }
    }

    function showUnsavedBar() {
        if (!unsavedBar) return;
        unsavedBar.classList.remove('translate-y-24', 'opacity-0', 'pointer-events-none');
    }

    function hideUnsavedBar() {
        if (!unsavedBar) return;
        unsavedBar.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
    }

    function saveSettings() {
        localStorage.setItem('firstName', firstNameInput.value);
        localStorage.setItem('lastName', lastNameInput.value);
        localStorage.setItem('email', emailInput.value);
        localStorage.setItem('bio', bioInput.value);

        // Update initial values
        initialValues.firstName = firstNameInput.value;
        initialValues.lastName = lastNameInput.value;
        initialValues.email = emailInput.value;
        initialValues.bio = bioInput.value;

        // Force global update
        if (window.DiaryManager) {
            window.DiaryManager.loadUserProfile();
        }

        // UI Feedback
        const originalText = saveBtn.innerText;
        saveBtn.innerText = 'Saved!';
        saveBtn.style.backgroundColor = '#4ade80'; // Green-400
        saveBtn.style.color = '#064e3b'; // Green-900

        setTimeout(() => {
            saveBtn.innerText = originalText;
            saveBtn.style.backgroundColor = '';
            saveBtn.style.color = '';
        }, 2000);

        hideUnsavedBar();
    }

    // --- Event Listeners ---

    // Inputs
    [firstNameInput, lastNameInput, emailInput, bioInput].forEach(input => {
        if (input) {
            input.addEventListener('input', checkUnsavedChanges);
        }
    });

    // Save
    if (saveBtn) saveBtn.addEventListener('click', saveSettings);

    // Discard
    if (discardBtn) discardBtn.addEventListener('click', () => {
        loadProfileSettings(); // Revert to saved
    });

    // Avatar Selection Logic
    const avatarModal = document.getElementById('avatar-modal');
    const closeAvatarModalBtn = document.getElementById('close-avatar-modal');
    const avatarGrid = document.getElementById('avatar-grid');
    const randomizeAvatarsBtn = document.getElementById('randomize-avatars-btn');

    if (uploadBtn) {
        uploadBtn.addEventListener('click', () => {
            // Open Modal
            if (avatarModal) {
                avatarModal.classList.remove('hidden');
                setTimeout(() => {
                    avatarModal.classList.remove('opacity-0');
                    avatarModal.querySelector('div').classList.remove('scale-95');
                }, 10);
                generateAvatars();
            }
        });
    }

    function closeAvatarModal() {
        if (!avatarModal) return;
        avatarModal.classList.add('opacity-0');
        avatarModal.querySelector('div').classList.add('scale-95');
        setTimeout(() => {
            avatarModal.classList.add('hidden');
        }, 300);
    }

    if (closeAvatarModalBtn) closeAvatarModalBtn.addEventListener('click', closeAvatarModal);

    // Close on click outside
    if (avatarModal) {
        avatarModal.addEventListener('click', (e) => {
            if (e.target === avatarModal) closeAvatarModal();
        });
    }

    if (randomizeAvatarsBtn) randomizeAvatarsBtn.addEventListener('click', generateAvatars);

    function generateAvatars() {
        if (!avatarGrid) return;
        avatarGrid.innerHTML = '';

        const style = 'adventurer'; // Cartoon style

        for (let i = 0; i < 6; i++) {
            const seed = Math.random().toString(36).substring(7);
            const url = `https://api.dicebear.com/9.x/${style}/svg?seed=${seed}`;

            const btn = document.createElement('button');
            btn.className = "w-full aspect-square rounded-xl overflow-hidden border-2 border-transparent hover:border-primary transition-all hover:scale-105 bg-slate-100 dark:bg-surface-dark-lighter relative group";
            btn.innerHTML = `
                <img src="${url}" class="w-full h-full object-cover" loading="lazy" />
                <div class="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span class="material-icons-round text-white font-bold drop-shadow-md">check</span>
                </div>
            `;

            btn.addEventListener('click', () => {
                selectAvatar(url);
            });

            avatarGrid.appendChild(btn);
        }
    }

    function selectAvatar(url) {
        localStorage.setItem('profileImg', url);
        updateProfileImages(url);
        closeAvatarModal();
    }

    // Remove Logic
    if (removeBtn) {
        removeBtn.addEventListener('click', () => {
            if (confirm("Remove profile picture?")) {
                const defaultImg = defaultData.profileImg;
                localStorage.setItem('profileImg', defaultImg);
                updateProfileImages(defaultImg);
            }
        });
    }

    // Initialization
    loadProfileSettings();
});
