# ChatGPT Chat Downloader

A Chrome extension that downloads your full ChatGPT conversation as a structured JSON file — including **who wrote each message** and **real timestamps**.

## Why this exists

I started going to the gym a few months ago with no idea about exercises. My trainer's handwriting was also pretty hard to read, so I started uploading my routines to ChatGPT and tracking everything there — what I did, how it felt, weights, reps. Six months later I wanted to analyze my progression, but there was no easy way to export the data. On top of that, ChatGPT doesn't show timestamps in the browser. So I built this.

## What it does

- Downloads the **complete conversation** (no need to scroll through it first)
- Captures **real timestamps** per message from ChatGPT's internal API
- Exports a clean **JSON file** ready for analysis in Python, R, or anything else

## Output format

```json
{
  "title": "My gym routine tracker",
  "url": "https://chatgpt.com/c/...",
  "exportedAt": "2026-02-25T12:00:00.000Z",
  "messageCount": 42,
  "messages": [
    {
      "role": "user",
      "text": "Today I did 3x10 squats at 60kg",
      "timestamp": "2025-09-01T18:32:11.000Z"
    },
    {
      "role": "assistant",
      "text": "Great session! That's a solid weight for 3 sets of 10...",
      "timestamp": "2025-09-01T18:32:14.000Z"
    }
  ]
}
```

## Installation

This extension is not on the Chrome Web Store. You need to load it manually (takes about 30 seconds):

1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (toggle in the top-right corner)
4. Click **Load unpacked** and select the `chatgpt-downloader` folder
5. Navigate to any ChatGPT conversation and click the extension icon

## Usage

1. Open a ChatGPT conversation (the page must finish loading)
2. Click the extension icon in the toolbar
3. Click **Download Conversation**
4. A `.json` file is saved to your downloads folder

## How it works

The extension injects a small script into the ChatGPT page that intercepts the same API call ChatGPT makes when loading a conversation. This gives access to the complete message history with real timestamps — without scraping the DOM or requiring any login from the extension itself.

If the interception fails for any reason, it falls back to reading the visible DOM (timestamps will be `null` in that case).

## Privacy

- All processing happens locally in your browser
- No data is sent to any external server
- The extension only activates on `chatgpt.com`
- The downloaded file stays on your machine

## License

MIT
