/**
 * YouTube Ad Blocker - Background Service Worker
 */

// Initialize default state
browser.runtime.onInstalled.addListener(() => {
    browser.storage.local.set({
        ytAdBlocker: {
            enabled: true,
            adsBlocked: 0,
            installedAt: Date.now(),
        }
    });
});

// Handle messages from popup
browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === 'getState') {
        browser.storage.local.get('ytAdBlocker').then(data => {
            sendResponse(data.ytAdBlocker || { enabled: true, adsBlocked: 0 });
        });
        return true;
    }

    if (msg.action === 'toggle') {
        browser.storage.local.get('ytAdBlocker').then(data => {
            const state = data.ytAdBlocker || {};
            state.enabled = msg.enabled;
            browser.storage.local.set({ ytAdBlocker: state });

            // Notify all YouTube tabs
            browser.tabs.query({ url: '*://*.youtube.com/*' }).then(tabs => {
                for (const tab of tabs) {
                    browser.tabs.sendMessage(tab.id, {
                        action: 'toggle',
                        enabled: msg.enabled,
                    }).catch(() => {});
                }
            });

            sendResponse({ ok: true });
        });
        return true;
    }
});

// Update badge with blocked count
async function updateBadge() {
    try {
        const data = await browser.storage.local.get('ytAdBlocker');
        const state = data.ytAdBlocker || {};
        const count = state.adsBlocked || 0;
        const text = count > 999 ? '999+' : count > 0 ? String(count) : '';

        await browser.action.setBadgeText({ text });
        await browser.action.setBadgeBackgroundColor({
            color: state.enabled ? '#cc0000' : '#666666'
        });
    } catch {}
}

// Update badge periodically
setInterval(updateBadge, 5000);
updateBadge();
