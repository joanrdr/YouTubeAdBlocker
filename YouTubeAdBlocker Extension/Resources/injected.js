/**
 * YouTube Ad Blocker - Injected Script v5
 * Back to intercepting ALL youtubei/ (this is what works)
 * Fix: preserve headers properly + skip non-JSON responses
 */
(function() {
    'use strict';
    if (window.__ytAbV5) return;
    window.__ytAbV5 = true;

    const REPLACEMENTS = [
        [/"adPlacements"/g,     '"xdPlacements"'],
        [/"playerAds"/g,        '"xlayerAds"'],
        [/"adSlots"/g,          '"xdSlots"'],
        [/"adBreakParams"/g,    '"xdBreakParams"'],
        [/"adBreakHeartbeatParams"/g, '"xdBreakHeartbeatParams"'],
        [/"instreamAdBreak"/g,  '"xnstreamAdBreak"'],
        [/"playerLegacyDesktopWatchAdsRenderer"/g, '"xlayerLegacyDesktopWatchAdsRenderer"'],
        [/"actionCompanionAdRenderer"/g, '"xctionCompanionAdRenderer"'],
        [/"promotedSparklesWebRenderer"/g, '"xromotedSparklesWebRenderer"'],
        [/"promotedSparklesTextSearchRenderer"/g, '"xromotedSparklesTextSearchRenderer"'],
        [/"promotedVideoRenderer"/g, '"xromotedVideoRenderer"'],
        [/"inFeedAdLayoutRenderer"/g, '"xnFeedAdLayoutRenderer"'],
        [/"adSlotAndLayoutRenderer"/g, '"xdSlotAndLayoutRenderer"'],
        [/"companionSlots"/g,   '"xompanionSlots"'],
    ];

    function corruptAds(text) {
        if (!text || typeof text !== 'string') return text;
        if (!text.includes('"adPlacements"') &&
            !text.includes('"playerAds"') &&
            !text.includes('"adSlots"') &&
            !text.includes('"adBreak"') &&
            !text.includes('"promoted') &&
            !text.includes('"companionSlots"') &&
            !text.includes('"inFeedAd"')) {
            return text; // No ad data, return untouched (fast path)
        }
        for (const [pat, rep] of REPLACEMENTS) {
            text = text.replace(pat, rep);
        }
        return text;
    }

    // ==========================================
    // HOOK: fetch() — ALL youtubei/ endpoints
    // Skip: googlevideo.com, non-youtubei URLs
    // Skip: log_event, heartbeat (no ad data, just telemetry)
    // ==========================================
    const origFetch = window.fetch;
    window.fetch = async function(...args) {
        const url = (typeof args[0] === 'string') ? args[0] : args[0]?.url || '';

        // Never touch video streams
        if (url.includes('googlevideo.com')) return origFetch.apply(this, args);
        // Only touch YouTube API
        if (!url.includes('youtubei/')) return origFetch.apply(this, args);
        // Skip telemetry endpoints (no ads, just overhead)
        if (url.includes('/log_event') || url.includes('/log_interaction') ||
            url.includes('/heartbeat') || url.includes('/stats')) {
            return origFetch.apply(this, args);
        }

        const response = await origFetch.apply(this, args);
        try {
            const ct = response.headers.get('content-type') || '';
            // Only process JSON responses
            if (!ct.includes('json') && !ct.includes('text')) return response;

            const text = await response.text();
            const cleaned = corruptAds(text);

            // If nothing changed, avoid creating new Response
            if (cleaned === text) return new Response(text, {
                status: response.status,
                statusText: response.statusText,
                headers: response.headers,
            });

            // Build new response preserving all headers
            const newHeaders = new Headers();
            response.headers.forEach((v, k) => newHeaders.set(k, v));

            return new Response(cleaned, {
                status: response.status,
                statusText: response.statusText,
                headers: newHeaders,
            });
        } catch {
            return response;
        }
    };
    window.fetch.toString = () => 'function fetch() { [native code] }';

    // ==========================================
    // HOOK: XHR — ALL youtubei/
    // ==========================================
    const xhrOpen = XMLHttpRequest.prototype.open;
    const xhrSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
        this._u = url || '';
        return xhrOpen.call(this, method, url, ...rest);
    };

    XMLHttpRequest.prototype.send = function(...args) {
        const url = this._u;
        if (url && url.includes('youtubei/') && !url.includes('googlevideo.com') &&
            !url.includes('/log_event') && !url.includes('/heartbeat') && !url.includes('/stats')) {
            this.addEventListener('readystatechange', function() {
                if (this.readyState === 4) {
                    try {
                        const cleaned = corruptAds(this.responseText);
                        if (cleaned !== this.responseText) {
                            Object.defineProperty(this, 'responseText', { value: cleaned, writable: false, configurable: true });
                            Object.defineProperty(this, 'response', { value: cleaned, writable: false, configurable: true });
                        }
                    } catch {}
                }
            });
        }
        return xhrSend.apply(this, args);
    };

    // ==========================================
    // Trap ytInitialPlayerResponse
    // ==========================================
    function cleanObj(obj) {
        if (!obj || typeof obj !== 'object') return obj;
        delete obj.adPlacements;
        delete obj.playerAds;
        delete obj.adSlots;
        delete obj.adBreakParams;
        delete obj.adBreakHeartbeatParams;
        return obj;
    }

    let _pr = window.ytInitialPlayerResponse;
    let _id = window.ytInitialData;
    if (_pr) cleanObj(_pr);
    if (_id) cleanObj(_id);

    try {
        Object.defineProperty(window, 'ytInitialPlayerResponse', {
            configurable: true, get() { return _pr; }, set(v) { _pr = cleanObj(v); }
        });
    } catch {}
    try {
        Object.defineProperty(window, 'ytInitialData', {
            configurable: true, get() { return _id; }, set(v) { _id = cleanObj(v); }
        });
    } catch {}

    console.log('[YT Ad Blocker] v5 active');
})();
