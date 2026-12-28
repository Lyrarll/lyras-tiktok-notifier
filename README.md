![Lyras TikTok Notifier](bilder/titelbild.png)

# Lyras TikTok Notifier

Eine Chrome-Erweiterung, die dir Bescheid sagt, wenn deine Lieblingsleute auf TikTok etwas Neues posten. Die Videos schaust du direkt in Chrome an, ohne TikTok zu öffnen und ohne Anmeldung.

### [⬇ Neueste Version herunterladen](https://github.com/Lyrarll/lyras-tiktok-notifier/releases/latest/download/Lyras-TikTok-Notifier.zip)

[English version below](#english)

## Installieren

1. Lade die ZIP oben herunter und **entpacke sie** (Rechtsklick > „Alle extrahieren“). Leg den Ordner irgendwohin, wo er bleiben kann, zum Beispiel in deine Dokumente. Chrome braucht ihn dauerhaft.
2. Gib in Chrome oben in die Adresszeile `chrome://extensions` ein.
3. Schalte oben rechts den **Entwicklermodus** ein (1 im Bild).
4. Klick auf **Entpackte Erweiterung laden** (2 im Bild) und wähle den entpackten Ordner aus. Es ist der richtige, wenn die Datei `manifest.json` direkt darin liegt.
5. Klick oben in Chrome auf das Puzzleteil und dann auf die Stecknadel neben „Lyras TikTok Notifier“. So bleibt das Symbol immer sichtbar.

![Entwicklermodus einschalten und Ordner laden](bilder/installieren.png)

## Loslegen

1. Klick auf das Lyra-Symbol.
2. Trag einen TikTok-Namen oder den Link zu einem Profil ein und drück auf **+**.
3. Fertig. Ab jetzt wird etwa alle 30 Minuten nachgeschaut. Beim ersten Mal merkt sich die Erweiterung nur den neuesten Post, gemeldet wird alles, was danach kommt.

Chrome muss dafür laufen, das Fenster der Erweiterung nicht.

## Was sie kann

<img src="bilder/beobachten.png" width="270" alt="Liste der beobachteten Personen"> <img src="bilder/neu.png" width="270" alt="Alle neuen Videos"> <img src="bilder/einstellungen.png" width="270" alt="Einstellungen">

**Beobachten**
- Meldung mit Vorschaubild und Ton, sobald ein neuer Post gefunden wird
- Das Zahnrad bei jeder Person: neue Posts automatisch speichern, eigener Klang, nur bei bestimmten Stichwörtern melden
- Ruhezeit: Nachts wird gesammelt, morgens kommt eine einzige Meldung
- Auf Wunsch auch aufs Handy, über Discord oder Telegram

**Anschauen**
- Der Reiter „Neu“ spielt alles Neue von allen Personen nacheinander ab
- Tempo, Wiederholen, Vollbild und ein schwebendes Fenster zum Nebenbeischauen
- Mini-Bildschirm an der Seite von Chrome, der beim Surfen offen bleibt
- Mit dem Herz landen Videos in deiner Merkliste

**Herunterladen**
- In der besten Qualität, die TikTok liefert, normalerweise ohne Wasserzeichen
- Nur, wenn der Ersteller das Herunterladen erlaubt

**Aussehen**
- Hell oder dunkel, eigene Farben, eigenes Hintergrundbild
- Deutsch oder Englisch

<img src="bilder/player.png" width="330" alt="Ein Video läuft im Mini-Bildschirm">

## Tasten im Player

| Taste | Was passiert |
| --- | --- |
| Leertaste | Pause und weiter |
| ← und → | voriges und nächstes Video |
| M | Ton an und aus |
| Esc | Player schließen |
| Strg + Umschalt + L | Erweiterung öffnen |
| Alt + Umschalt + C | sofort nach neuen Posts schauen |

## Aktualisieren

Gibt es eine neue Version, steht das oben in der Erweiterung.

1. Lade die neue ZIP herunter und entpacke sie.
2. Kopiere den Inhalt **in deinen alten Ordner** und ersetze die Dateien. Nimmst du einen anderen Ordner, fängst du mit einer leeren Liste an.
3. Klick in `chrome://extensions` bei der Erweiterung auf den Neu-laden-Pfeil.

## Wenn etwas nicht klappt

**Es kommt keine Meldung.** Drück in den Einstellungen unter „Benachrichtigung“ auf „Test“. Kommt nichts, sind Meldungen von Chrome in Windows aus: Windows-Einstellungen > System > Benachrichtigungen. Auch „Nicht stören“ blockiert sie.

**„TikTok begrenzt gerade die Anfragen“.** TikTok macht bei zu vielen Anfragen kurz dicht. Die Erweiterung wartet von selbst und probiert es später wieder.

**„TikTok verlangt eine Verifizierung“.** Öffne tiktok.com einmal ganz normal und löse dort die Aufgabe.

**Kurz geht ein kleiner Tab auf.** Das ist normal. So holt sich die Erweiterung Videos und Profile, danach schließt er sich.

**Windows spielt ein gespeichertes Video nicht ab.** Nimm den [VLC Player](https://www.videolan.org/vlc/).

## Gut zu wissen

- Private Profile gehen nicht.
- Deine Listen und Einstellungen bleiben in deinem Chrome. Ist bei dir die Chrome-Synchronisierung an, gleicht Chrome die Personenliste zwischen deinen Geräten ab.
- Die Erweiterung fragt TikTok ab und höchstens alle 12 Stunden GitHub, ob es eine neue Version gibt. Discord und Telegram nur, wenn du sie einrichtest.
- Das ist ein privates Projekt und gehört nicht zu TikTok. Ändert TikTok seine Seite, kann etwas ausfallen.
- Videos gehören den Leuten, die sie gemacht haben. Lade nichts ohne ihre Erlaubnis woanders hoch.

---

## English

A Chrome extension that tells you when people you follow post something new on TikTok. Watch the videos right in Chrome, no login needed.

1. [Download the ZIP](https://github.com/Lyrarll/lyras-tiktok-notifier/releases/latest/download/Lyras-TikTok-Notifier.zip) and extract it to a folder you will keep.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the extracted folder (the one that contains `manifest.json`).
4. Click the lyre icon, then switch the language: last tab > **Sprache / Language** > **English**.
5. Enter a TikTok username and press **+**. New posts are checked about every 30 minutes while Chrome is running.

To update, replace the files in the same folder and press the reload arrow in `chrome://extensions`.

This is a private project and is not affiliated with TikTok. Downloads only work if the creator allows them. Please do not re-upload other people's videos without permission.
