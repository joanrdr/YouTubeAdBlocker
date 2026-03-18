/**
 * YouTube Ad Blocker - Popup Script
 */

const toggleSwitch = document.getElementById('toggleSwitch');
const toggleStatus = document.getElementById('toggleStatus');
const adsBlockedEl = document.getElementById('adsBlocked');
const dots = document.querySelectorAll('.layer-dot');

// Load state
async function loadState() {
    try {
        // Try getting stats from active YouTube tab first
        const tabs = await browser.tabs.query({ active: true, currentWindow: true });
        if (tabs[0]?.url?.includes('youtube.com')) {
            try {
                const response = await browser.tabs.sendMessage(tabs[0].id, { action: 'getStats' });
                if (response) {
                    updateUI(response.enabled, response.adsBlocked);
                    return;
                }
            } catch {}
        }

        // Fallback to storage
        const data = await browser.storage.local.get('ytAdBlocker');
        const state = data.ytAdBlocker || { enabled: true, adsBlocked: 0 };
        updateUI(state.enabled, state.adsBlocked);
    } catch {
        updateUI(true, 0);
    }
}

function updateUI(enabled, count) {
    toggleSwitch.checked = enabled;
    adsBlockedEl.textContent = formatCount(count || 0);

    if (enabled) {
        toggleStatus.textContent = 'Activa';
        toggleStatus.className = 'toggle-status on';
        document.body.classList.remove('disabled');
    } else {
        toggleStatus.textContent = 'Desactivada';
        toggleStatus.className = 'toggle-status off';
        document.body.classList.add('disabled');
    }

    dots.forEach(dot => {
        dot.classList.toggle('off', !enabled);
    });
}

function formatCount(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return String(n);
}

// Toggle handler
toggleSwitch.addEventListener('change', async () => {
    const enabled = toggleSwitch.checked;
    updateUI(enabled, parseInt(adsBlockedEl.textContent) || 0);

    // Notify background
    browser.runtime.sendMessage({ action: 'toggle', enabled }).catch(() => {});
});

// Init
loadState();

// Refresh stats while popup is open
setInterval(loadState, 2000);
