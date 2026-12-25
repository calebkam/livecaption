# Live Captions for ProPresenter (web version) v0.1.7

Captions using the speech recognition built into Chrome. No AI credits, no
accounts, no API keys, nothing to install.

- `index.html`: operator page. Open in Google Chrome on the computer that hears the audio.
- `display.html`: the page ProPresenter shows.
- `relay.js`: passes encrypted captions between them.

## Publish on GitHub Pages
1. Create a repository (public, unless your GitHub plan allows Pages on private ones).
2. **Add file > Upload files**, then upload these files to the top level.
3. **Settings > Pages**: source "Deploy from a branch", branch `main`, folder `/ (root)`.
4. After a minute or two, open the address GitHub shows there.

## Use
1. Open the site in Chrome, pick the audio input, press **Start listening**.
2. Copy the screen link.
3. In ProPresenter, create a Prop with a full-screen shape, set its fill to a
   website, and paste the link.

Full step-by-step instructions are at the bottom of the operator page.

Keep the operator page open and visible (not minimised) during the service.

## Text settings
Font size, text colour, font, text timeout, capitals, the black bar, alignment and top or bottom position are set on the operator page and apply live.
Text that has left the screen (timeout, Hide or Clear) is deleted and not shown again.
Fonts must be installed on the ProPresenter computer, except OpenDyslexic, which
is downloaded from the jsDelivr network. See `changelog.html` for version history.

## Screen options
To override a setting for one screen, add it before the `#`, for example `display.html?v=0.1.7&lines=3&size=6#k=...`

| Option | Meaning | Default |
|---|---|---|
| lines | lines of text | 2 |
| size | text size, % of height | 7 |
| color | text colour | white |
| bg | background colour | see-through |
| align | left, center, right | left |
| caps | `1` for capitals | off |
| font | installed font name | Helvetica |

## What to know
- **Internet is required** on both computers.
- **Audio:** by default Chrome sends it to Google to be transcribed. Ticking
  "Keep audio on this computer" avoids that where the browser supports it.
- **Caption text** goes through EMQX's free public broker (`broker.emqx.io`),
  encrypted with the key in your screen link. It has no uptime promise. To use a
  different broker, change `BROKER` in `relay.js`.
- **Treat the screen link like a password.** Anyone who has it can read the
  captions and could put their own text on your screen. Don't commit it to the
  repository. "Make a new link" replaces it.
- Some browsers ignore the input choice and use the computer's default microphone.
