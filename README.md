![Lyras TikTok Notifier](images/title.png)

# Lyras TikTok Notifier

A Chrome extension that tells you when your favorite people post something new on TikTok. You watch the videos right in Chrome, no login needed.

### [⬇ Download the latest version](https://github.com/Lyrarll/lyras-tiktok-notifier/releases/latest/download/Lyras-TikTok-Notifier.zip)

[Deutsche Anleitung](README.de.md)

## Install

1. Download the ZIP above and **extract it** (right-click > "Extract All"). Put the folder somewhere it can stay, for example in your documents. Chrome needs it permanently.
2. Type `chrome://extensions` into the address bar in Chrome.
3. Turn on **Developer mode** at the top right (1 in the picture).
4. Click **Load unpacked** (2 in the picture) and choose the extracted folder. It is the right one if the file `manifest.json` is directly inside.
5. Click the puzzle piece at the top of Chrome, then the pin next to "Lyras TikTok Notifier". That keeps the icon visible.

![Turn on developer mode and load the folder](images/install.png)

## Get started

1. Click the lyre icon.
2. The extension starts in German. To switch, open the last tab (**Einstellungen**) > **Sprache / Language** > **English**.
3. Go back to the first tab, enter a TikTok username or a profile link and press **+**.

That's it. New posts are checked about every 30 minutes. The first check only remembers the latest post, and you get notified about everything after that.

Chrome has to be running, but the extension window does not have to be open.

## What it can do

<img src="images/watching.png" width="270" alt="List of people you watch"> <img src="images/new.png" width="270" alt="All new videos"> <img src="images/settings.png" width="270" alt="Settings">

**Watching**
- Notification with preview image and sound when a new post is found
- The gear next to each person: save new posts automatically, pick a sound, or only get notified for certain keywords
- Quiet hours: posts are collected and sent as one notification afterwards
- Notifications on your phone through Discord or Telegram, if you want

**Playing**
- The "New" tab plays everything new from everyone, one after another
- Speed, repeat, full screen and a floating window
- A mini screen at the side of Chrome that stays open while you browse
- Press the heart to save videos for later

**Downloading**
- In the best quality TikTok delivers, normally without a watermark
- Only if the creator allows downloads

**Look**
- Light or dark, your own colors, your own background image
- English or German

<img src="images/player.png" width="330" alt="A video playing in the mini screen">

## Keys in the player

| Key | What it does |
| --- | --- |
| Space | pause and resume |
| ← and → | previous and next video |
| M | sound on and off |
| Esc | close the player |
| Ctrl + Shift + L | open the extension |
| Alt + Shift + C | check for new posts now |

## Update

When there is a new version, the extension tells you at the top.

1. Download the new ZIP and extract it.
2. Copy the contents **into your old folder** and replace the files. If you use a different folder, you start with an empty list.
3. In `chrome://extensions`, click the reload arrow on the extension.

## If something does not work

**No notifications.** Open the settings, then "Notification", and press "Test". If nothing shows up, Chrome notifications are turned off in Windows: Windows Settings > System > Notifications. "Do not disturb" blocks them too.

**"TikTok is limiting requests right now".** TikTok blocks for a while when there are too many requests. The extension waits on its own and tries again later.

**"TikTok asks for a verification".** Open tiktok.com normally and solve the puzzle there.

**A small tab opens for a moment.** That is normal. The extension uses it to load videos and profiles, then it closes again.

**Windows cannot play a saved video.** Use the [VLC player](https://www.videolan.org/vlc/).

## Good to know

- Private profiles do not work.
- Your lists and settings stay in your Chrome. If Chrome sync is on, Chrome shares the list of people between your devices.
- The extension contacts TikTok, and GitHub at most every 12 hours to look for a new version. It only contacts Discord and Telegram if you set them up.
- This is a private project and is not affiliated with TikTok. If TikTok changes its site, something may stop working.
- Videos belong to the people who made them. Do not re-upload anything without their permission.
