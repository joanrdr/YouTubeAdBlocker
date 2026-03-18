# YouTube Ad Blocker for Safari

**Professional YouTube ad blocker extension for Safari on macOS.**

Developed by **Joan Rodriguez**

## Features

- Blocks all YouTube pre-roll, mid-roll, and banner ads
- 4 layers of protection:
  - **Network blocking** — declarativeNetRequest rules block ad domains
  - **CSS hiding** — instantly hides ad overlays and banners
  - **DOM removal** — MutationObserver removes ad elements + auto-skip
  - **API interception** — corrupts ad data in YouTube API responses before the player reads it
- Dismisses anti-adblock popups automatically
- Speed-skips any ads that get through (16x fast-forward)
- Zero tracking, zero data collection
- Professional popup UI with stats

## Installation

### Quick Install (DMG)
1. Download `YouTubeAdBlocker_Installer.dmg`
2. Open the DMG
3. Drag `YouTubeAdBlocker` to `Applications`
4. Open the app from Applications
5. In Safari: **Settings → Extensions → Enable YouTube Ad Blocker**
6. Grant permission for youtube.com

### Quick Install (Script)
1. Double-click `Instalar_YouTubeAdBlocker.command`
2. Follow the on-screen instructions

### Build from Source
1. Open `YouTubeAdBlocker.xcodeproj` in Xcode
2. Set your Development Team in Signing & Capabilities
3. Build and Run (Cmd+R)

## Requirements

- macOS 12.0 or later
- Safari 15.4 or later
- Xcode 15+ (for building from source)

## Tech Stack

- Swift (macOS app + Safari extension handler)
- JavaScript (content scripts, API interception)
- CSS (ad element hiding)
- Manifest V3 (Safari Web Extension)

## Project Structure

```
YouTubeAdBlocker/
├── YouTubeAdBlocker/                    # macOS app
│   ├── AppDelegate.swift
│   ├── ViewController.swift
│   └── Base.lproj/Main.html
├── YouTubeAdBlocker Extension/          # Safari extension
│   ├── SafariWebExtensionHandler.swift
│   └── Resources/
│       ├── manifest.json                # Manifest V3
│       ├── rules.json                   # Network blocking rules
│       ├── styles.css                   # CSS ad hiding
│       ├── content.js                   # DOM manipulation + auto-skip
│       ├── injected.js                  # fetch/XHR interception
│       ├── background.js                # Service worker
│       ├── popup.html / popup.js        # Extension popup UI
│       └── images/                      # Icons
└── YouTubeAdBlocker.xcodeproj
```

## License

MIT License

## Author

**Joan Rodriguez** — 2026
