# MakerHub Setup Guide

Follow these steps in order. Takes about 15-20 minutes total.

---

## Step 1 — Install Node.js (if you don't have it)

1. Go to https://nodejs.org
2. Download and install the LTS version
3. Verify it worked: open a terminal and run `node --version`

---

## Step 2 — Set Up Firebase

1. Go to https://console.firebase.google.com
2. Click **"Add project"**
3. Name it `makerhub` → click through the setup (you can disable Google Analytics)
4. Once created, click **"Web"** (the `</>` icon) to add a web app
5. Name it `makerhub` → click **Register app**
6. You'll see a config object like this — **copy it**:
   ```js
   const firebaseConfig = {
     apiKey: "...",
     authDomain: "...",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "..."
   };
   ```
7. Open `src/firebase/config.js` in the MakerHub folder
8. Replace the placeholder values with your real values

### Enable Firestore Database
1. In Firebase Console, go to **Build → Firestore Database**
2. Click **Create database**
3. Choose **Start in test mode** → click through
4. That's it — Firestore is ready

---

## Step 3 — Run the App Locally

Open a terminal in the makerhub folder and run:

```bash
npm install
npm start
```

The app will open at http://localhost:3000
Your 13 projects will automatically load on first run.

---

## Step 4 — Set Up GitHub Pages (so it works on your phone too)

### 4a — Create a GitHub account (if needed)
Go to https://github.com and sign up (free)

### 4b — Create a new repository
1. Click **"New"** (top left, green button)
2. Name it `makerhub`
3. Set it to **Public**
4. Click **Create repository**

### 4c — Add your GitHub username to package.json
Open `package.json` and find this line:
```json
"homepage": ".",
```
Change it to:
```json
"homepage": "https://YOUR-GITHUB-USERNAME.github.io/makerhub",
```

### 4d — Initialize git and push
In your terminal (inside the makerhub folder):

```bash
git init
git add .
git commit -m "Initial MakerHub"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/makerhub.git
git push -u origin main
```

### 4e — Deploy to GitHub Pages
```bash
npm install gh-pages --save-dev
npm run deploy
```

### 4f — Enable GitHub Pages
1. Go to your repo on GitHub
2. Click **Settings → Pages**
3. Under Source, select **gh-pages** branch
4. Click Save

Your app will be live at: `https://YOUR-USERNAME.github.io/makerhub`

Open that URL on your phone — it will sync with your PC via Firebase automatically!

---

## Step 5 — Using Claude Outside the App

The app has a **"Copy for Claude"** button on every project detail page.
Hit that button, then paste into any Claude chat to get context-aware help on that project.
Claude will know your full project state, steps, materials, and notes.

---

## Troubleshooting

**App won't start:** Make sure you ran `npm install` first

**Firebase errors:** Double-check your config values in `src/firebase/config.js` — make sure there are no extra spaces or quotes

**Phone and PC not syncing:** Make sure you're opening the same GitHub Pages URL on both devices (not localhost)

**"Permission denied" from Firestore:** Go back to Firebase Console → Firestore → Rules, and make sure rules are set to test mode (allow read, write for now)
