# Job Hunter Agent for Naomie

An autonomous recruitment suite featuring a high-fidelity glassmorphism dark-theme dashboard. The system automatically searches major job platforms (e.g., Welcome to the Jungle, APEC, LinkedIn, Indeed, Glassdoor), evaluates listing descriptions against Naomie's professional CV, scores compatibility from 1 to 10, drafts role-tailored cover letters, and dispatches applications via Gmail SMTP.

---

## Core Features

1. **Autonomous Search Crawler**:
   - Standalone CLI script and serverless API route configured to crawl 5 major job sites based on target criteria.
2. **AI Compatibility Matrix**:
   - Grades matching jobs from 1 to 10 by evaluating Jaccard skill overlaps, highlighting strengths, identifying skill gaps, and offering visual CV optimization advice.
3. **Glassmorphism Dark UI**:
   - Sleek translucent cards, radial glow variables, responsive statistics grid, detail side panels, and interactive input forms.
4. **Nodemailer Gmail Dispatch**:
   - Integrates custom text draft editors and SMTP email queues with mock handshaking log feedback.
5. **Scheduled Task Automation**:
   - Multi-environment scheduling ready for local macOS crontab or Vercel serverless crons (4x daily).

---

## Tech Stack & Architecture

- **Framework**: Next.js 14 (App Router)
- **Styling**: Vanilla CSS Modules (featuring glassmorphism, glow keyframes, and global obsidian variables)
- **Email Utility**: Nodemailer
- **State Store**: Native JSON database (`data/db.json` and `data/cv.json`) supporting modular migration

---

## Getting Started Locally

### 1. Install Dependencies
Ensure you have Node.js (v18+) installed.
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` or `.env.local` file in the root folder to supply email credentials and AI keys:
```env
# Gmail SMTP Dispatch configuration
GMAIL_USER=naomie.cabon@gmail.com
GMAIL_PASS=YOUR_GMAIL_APP_PASSWORD

# Optional AI API Key (falls back to local grading if not supplied)
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```
*Note: To generate a Gmail app password, navigate to [Google App Passwords](https://myaccount.google.com/apppasswords).*

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to view the interactive dashboard.

### 4. Execute Manual Crawler Search
You can run the search crawler CLI script at any time in your console:
```bash
npm run search-jobs
```

---

## Automation & Scheduling (4x Daily)

The application is pre-configured to run search crawls 4 times per day (every 6 hours).

### Option A: Serverless Vercel Cron (Recommended)
Vercel reads the included `vercel.json` configuration and automatically launches the `/api/cron` scraper endpoint at `0 */6 * * *` (12:00 AM, 6:00 AM, 12:00 PM, 6:00 PM UTC). No extra setup is required once deployed.

### Option B: Local macOS Crontab
To run the crawler script directly on your computer, open your system crontab:
```bash
crontab -e
```
Add the following line to schedule execution every 6 hours:
```cron
0 */6 * * * cd /Users/naomiecabon/.gemini/antigravity/scratch/job-hunter-agent && npm run search-jobs >> ./data/cron-logs.txt 2>&1
```

---

## Deployment & Repository Management

We have bundled interactive scripts to simplify hosting and publishing:

### 1. Publish to GitHub
Initializes a local Git repository, creates a standard ignore file, commits your workspace, and provides remote link guides.
```bash
./publish-github.sh
```

### 2. Deploy to Vercel
Links your project to your Vercel account, structures production environments, and deploys the active dashboard.
```bash
./deploy-vercel.sh
```

---

## Customizing Your Profile
- Customize Naomie's professional title, summary, and skills inside the **CV & Criteria Settings** tab directly on the dashboard. Changes will immediately write to `data/cv.json` and affect downstream matching grades.
- Update target criteria keywords and locations in the settings tab to dictate what positions the crawler matches and indexes.
