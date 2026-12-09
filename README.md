# Proposal Website — WRC Pokhara (Computer Engineering)

A personalized, interactive proposal website crafted for a **Computer Engineering** student at **WRC (Paschimanchal Campus), Pokhara**, featuring a starlit **Machhapuchhre & Phewa Lake** backdrop, an interactive boot terminal, campus memory cards, a `git log` of feelings, a heartfelt letter, and a golden-lantern celebration with a downloadable PNG keepsake card.

## Quick Customization

You have two easy ways to put your names and personal touches in:

1. **Right in the browser**: Open `index.html`, click **Personalize** in the top-right corner, fill in her name, your name, and batch/message, then click **Copy Shareable Link** (for hosted sites) or **Download config.js**.
2. **Edit `config.js` directly**: Open `config.js` in any editor and update `herName`, `hisName`, `batchLabel`, `memories`, `reasons`, `letterParagraphs`, and `proposalQuestion`.

## Preview Locally

You can open `index.html` directly in your browser, or run a quick local static server:

```powershell
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Free Hosting Tips (Before Sending Her the Link)

- **GitHub Pages**: Push these files (`index.html`, `styles.css`, `script.js`, `config.js`) to a GitHub repository and enable Pages from the `main` branch.
- **Netlify Drop / Cloudflare Pages / Vercel**: Drag and drop the project folder to get an instant HTTPS link you can text her.
- **Tip**: When sending the link, add `?share=1` at the end (or use **Copy Shareable Link**) so the **Personalize** button stays hidden for her.
