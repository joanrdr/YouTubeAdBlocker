/**
 * YouTube Ad Blocker - Content Script v3
 * Two strategies:
 * 1. Inject interceptor into page context (corrupt ad data)
 * 2. Speed-skip any ads that get through (100ms polling)
 */
(function() {
    'use strict';

    let adsBlocked = 0;

    // ==========================================
    // STRATEGY 1: Inject interceptor into page
    // Try both methods: external file + inline
    // ==========================================

    // Method A: External file (web_accessible_resources)
    try {
        const s = document.createElement('script');
        s.src = browser.runtime.getURL('injected.js');
        s.onload = () => s.remove();
        (document.head || document.documentElement).prepend(s);
    } catch(e) {
        console.log('[YT Ad Blocker] External inject failed:', e);
    }

    // Method B: Inline injection (bypasses CSP issues with external)
    try {
        const code = `(function(){
            if(window.__ytAbV5)return;
            window.__ytAbV5=true;
            const R=[[/"adPlacements"/g,'"xdPlacements"'],[/"playerAds"/g,'"xlayerAds"'],[/"adSlots"/g,'"xdSlots"'],[/"adBreakParams"/g,'"xdBreakParams"'],[/"adBreakHeartbeatParams"/g,'"xdBreakHeartbeatParams"'],[/"instreamAdBreak"/g,'"xnstreamAdBreak"'],[/"playerLegacyDesktopWatchAdsRenderer"/g,'"xlayerLegacyDesktopWatchAdsRenderer"'],[/"actionCompanionAdRenderer"/g,'"xctionCompanionAdRenderer"'],[/"promotedSparklesWebRenderer"/g,'"xromotedSparklesWebRenderer"'],[/"promotedSparklesTextSearchRenderer"/g,'"xromotedSparklesTextSearchRenderer"'],[/"promotedVideoRenderer"/g,'"xromotedVideoRenderer"'],[/"inFeedAdLayoutRenderer"/g,'"xnFeedAdLayoutRenderer"'],[/"adSlotAndLayoutRenderer"/g,'"xdSlotAndLayoutRenderer"'],[/"companionSlots"/g,'"xompanionSlots"']];
            function c(t){if(!t||typeof t!=='string')return t;if(!t.includes('"adPlacements"')&&!t.includes('"playerAds"')&&!t.includes('"adSlots"')&&!t.includes('"adBreak"')&&!t.includes('"promoted')&&!t.includes('"companionSlots"')&&!t.includes('"inFeedAd"'))return t;for(const[p,r]of R)t=t.replace(p,r);return t}
            const oF=window.fetch;
            window.fetch=async function(...a){const u=(typeof a[0]==='string')?a[0]:a[0]?.url||'';if(u.includes('googlevideo.com')||!u.includes('youtubei/')||u.includes('/log_event')||u.includes('/heartbeat')||u.includes('/stats'))return oF.apply(this,a);const r=await oF.apply(this,a);try{const t=await r.text();const cl=c(t);const h=new Headers();r.headers.forEach((v,k)=>h.set(k,v));return new Response(cl,{status:r.status,statusText:r.statusText,headers:h})}catch{return r}};
            window.fetch.toString=()=>'function fetch() { [native code] }';
            const xO=XMLHttpRequest.prototype.open,xS=XMLHttpRequest.prototype.send;
            XMLHttpRequest.prototype.open=function(m,u,...r){this._u=u||'';return xO.call(this,m,u,...r)};
            XMLHttpRequest.prototype.send=function(...a){const u=this._u;if(u&&u.includes('youtubei/')&&!u.includes('googlevideo.com')&&!u.includes('/log_event')&&!u.includes('/heartbeat')){this.addEventListener('readystatechange',function(){if(this.readyState===4){try{const cl=c(this.responseText);if(cl!==this.responseText){Object.defineProperty(this,'responseText',{value:cl,writable:false,configurable:true});Object.defineProperty(this,'response',{value:cl,writable:false,configurable:true})}}catch{}}});}return xS.apply(this,a)};
            function cl(o){if(!o||typeof o!=='object')return o;delete o.adPlacements;delete o.playerAds;delete o.adSlots;delete o.adBreakParams;delete o.adBreakHeartbeatParams;return o}
            let _p=window.ytInitialPlayerResponse;if(_p)cl(_p);try{Object.defineProperty(window,'ytInitialPlayerResponse',{configurable:true,get(){return _p},set(v){_p=cl(v)}})}catch{}
            let _d=window.ytInitialData;if(_d)cl(_d);try{Object.defineProperty(window,'ytInitialData',{configurable:true,get(){return _d},set(v){_d=cl(v)}})}catch{}
            console.log('[YT Ad Blocker] v5 inline active');
        })();`;

        const script = document.createElement('script');
        script.textContent = code;
        (document.head || document.documentElement).prepend(script);
        script.remove();
    } catch(e) {
        console.log('[YT Ad Blocker] Inline inject failed:', e);
    }

    // ==========================================
    // STRATEGY 2: Speed-skip + DOM removal
    // This catches anything that gets through
    // ==========================================

    const SKIP_SELECTORS = [
        '.ytp-ad-skip-button',
        '.ytp-ad-skip-button-modern',
        '.ytp-skip-ad-button',
        'button.ytp-ad-skip-button',
        '.ytp-ad-skip-button-slot button',
        '.ytp-ad-skip-button-container button',
        '[id^="skip-button"]',
        '.ytp-ad-skip-button-text',
    ];

    const AD_SELECTORS = [
        '#player-ads',
        '#masthead-ad',
        '#merch-shelf',
        '#offer-module',
        'ytd-ad-slot-renderer',
        'ytd-banner-promo-renderer',
        'ytd-in-feed-ad-layout-renderer',
        'ytd-promoted-sparkles-web-renderer',
        'ytd-promoted-video-renderer',
        'ytd-display-ad-renderer',
        'ytd-compact-promoted-video-renderer',
        'ytd-search-pyv-renderer',
        'ytd-video-masthead-ad-v3-renderer',
        'ytd-primetime-promo-renderer',
        'ytd-action-companion-ad-renderer',
        'ytd-mealbar-promo-renderer',
        'ytd-statement-banner-renderer',
        'yt-enforce-ad-blocker-renderer',
        'ytd-enforcement-message-view-model',
    ];

    function isAdPlaying() {
        const player = document.querySelector('#movie_player');
        if (!player) return false;
        return player.classList.contains('ad-showing') ||
               player.classList.contains('ad-interrupting') ||
               !!document.querySelector('.ytp-ad-player-overlay') ||
               !!document.querySelector('.ytp-ad-text-overlay') ||
               !!document.querySelector('.ytp-ad-skip-button-container');
    }

    function speedSkipAd() {
        if (!isAdPlaying()) return;

        // 1. Try clicking skip button
        for (const sel of SKIP_SELECTORS) {
            const btn = document.querySelector(sel);
            if (btn) {
                btn.click();
                btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                adsBlocked++;
                return;
            }
        }

        // 2. Speed-skip: set video to end at max speed
        const video = document.querySelector('video');
        if (video) {
            video.muted = true;
            try { video.playbackRate = 16; } catch {}
            if (video.duration && isFinite(video.duration) && video.duration > 0.5) {
                video.currentTime = video.duration - 0.1;
            }
            adsBlocked++;
        }

        // 3. Remove ad-showing class
        const player = document.querySelector('#movie_player');
        if (player) {
            player.classList.remove('ad-showing', 'ad-interrupting');
        }
    }

    function removeAdElements() {
        for (const sel of AD_SELECTORS) {
            try {
                document.querySelectorAll(sel).forEach(el => {
                    el.remove();
                    adsBlocked++;
                });
            } catch {}
        }
    }

    function dismissPopups() {
        // Anti-adblock dialog
        document.querySelectorAll(
            'tp-yt-paper-dialog:has(yt-enforce-ad-blocker-renderer), ' +
            'tp-yt-paper-dialog:has(ytd-enforcement-message-view-model), ' +
            'tp-yt-iron-overlay-backdrop'
        ).forEach(el => { el.remove(); adsBlocked++; });

        document.documentElement.style.removeProperty('overflow');
        document.body?.style.removeProperty('overflow');
    }

    // Unmute video after ad is gone
    function restoreVideo() {
        if (isAdPlaying()) return;
        const video = document.querySelector('video');
        if (video && video.muted && video.playbackRate > 2) {
            video.muted = false;
            video.playbackRate = 1;
        }
    }

    function check() {
        speedSkipAd();
        removeAdElements();
        dismissPopups();
        restoreVideo();
    }

    // ==========================================
    // Run check every 100ms (aggressive)
    // ==========================================
    setInterval(check, 100);

    // MutationObserver for instant response
    const obs = new MutationObserver(() => check());
    if (document.documentElement) {
        obs.observe(document.documentElement, {
            childList: true, subtree: true,
            attributes: true, attributeFilter: ['class']
        });
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            obs.observe(document.documentElement, {
                childList: true, subtree: true,
                attributes: true, attributeFilter: ['class']
            });
        });
    }

    // SPA navigation
    document.addEventListener('yt-navigate-finish', check);
    document.addEventListener('yt-page-data-updated', check);

    // ==========================================
    // Save stats + message handler
    // ==========================================
    function saveStats() {
        try { browser.storage.local.set({ ytAdBlocker: { enabled: true, adsBlocked } }); } catch {}
    }
    setInterval(saveStats, 2000);

    try {
        browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
            if (msg.action === 'getStats') sendResponse({ adsBlocked, enabled: true });
            return true;
        });
    } catch {}

    console.log('[YT Ad Blocker] Content script v3 loaded');
})();
