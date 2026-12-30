# Project Handoff & Progress History

**Project:** TicketFlow — Automated Support Ticket System (`v3.0.0`)  
**Local Folder:** `C:\Users\OIS\.gemini\antigravity\scratch\automated-support-ticket-system`  
**GitHub Repo:** https://github.com/mdhamzadul/automated-support-ticket-system (`main` branch)  
**Live Demo (Vercel, Public / No Auth Gate):** https://automated-support-ticket-system.vercel.app  
**Google Doc (Research Paper — Anyone Can View):** https://docs.google.com/document/d/1uhZvYmlSZN3CTBdyTj5xqR2d2LSctksiveOhLoNzR1Q/edit?usp=drivesdk  
**Google Account Used for Drive/Vercel:** `mdhamzadulislam397@gmail.com`  
**Last Updated:** 2026-12-30

---

## 1. What Has Been Completed So Far
1. **Core Full-Stack Application & Tests (87/87 Passing):**
   - Zero-dependency Node.js (`>= 22.5.0`) REST API (`server.js`, `src/`), 12-table 3NF SQLite (`node:sqlite`), RBAC with server-side private note isolation, `scrypt` password hashing, `HttpOnly` sessions, SLA escalation + 48h auto-close worker, PWA (`manifest.json`, `sw.js`), and Android WebView project (`android-app/`).
   - Field support features: Location/Room, Device/Asset ID, Contact Phone (`tel:` link), Walk-in/Phone Call quick log, Instant Close + Resolution Summary, Daily/Weekly/Monthly period stats, and **per-ticket resolution duration (`Solved in` / `Elapsed`) + Average Resolution Time** (`a51b005`).
2. **Vercel Live Deployment (Public Showcase Ready):**
   - Configured `server.js` + `vercel.json` (`9f4290f`), set `SESSION_SECRET` env var, added HMAC stateless session fallback for multi-instance serverless (`3930781`), fixed `/api/events` SSE 300s timeout (`26754d1`), and disabled Vercel SSO deployment protection so anyone can open the live URL directly.
   - *Note:* Vercel uses ephemeral `/tmp` storage (for demo/showcase). For permanent office data, run locally (`node server.js`) or via Docker (`docker compose up -d`).
3. **CSE 3292 Deliverables Created & Saved in This Folder:**
   - `Startup_Idea_Proposal.pdf` (75 KB) & `Startup_Idea_Proposal.docx` — Ready to upload for **Project Proposal**.
   - `Assignment_1_CSE3292.pdf` (342 KB) — Complete Assignment 1 with verified code, line numbers, live UI screenshot, SQLite table records, and Network Tab view (`25d0af6`).
   - `SRS_AND_ERD.md` & `src/db/schema.sql` — Use this to print/draw the **Schema Diagram** hardcopy for **Assignment 2**.
   - `paper/` (`paper.tex`, `references.bib`, `paper.pdf`, `peer_review_report.md`) — arXiv-ready research paper + uploaded to Google Docs (`635e17f`).
   - `Presentation_Slides_CSE3292.pdf` (866 KB, 6 widescreen slides with direct GitHub code links).
   - `Speaker_Guide_Bangla_CSE3292.pdf` (149 KB, Slide 1–6 Bangla script + 5-min Live Code Q&A cheat sheet).

---

## 2. How to Run on Your Home PC (After Copying from Pendrive)
1. Ensure **Node.js `>= 22.5.0`** is installed (`node -v`).
2. Open Terminal / PowerShell inside the copied `automated-support-ticket-system` folder.
3. Start the server (no `npm install` needed):
   ```powershell
   node server.js
   ```
4. Open in browser: `http://127.0.0.1:8080`
5. Run automated tests anytime:
   ```powershell
   node test_enterprise_features.js
   node test_backend_api.js
   ```
   *(If you continue with an AI assistant on your home PC, just tell it: **"Read `PROJECT_HANDOFF_HISTORY.md` and continue from Next Steps."**)*

---

## 3. Next Steps (What Is Left to Do on `https://cse3292.nubcse.com`)
*(Deadline: **1st January 2026**, except Live Presentation)*
- [ ] **Group Registration:** Register group (`Md Hamzadul Islam` `42240201804` & `MD. Deloyer Hossain` `42240201814`) on https://cse3292.nubcse.com.
- [ ] **Upload Project Proposal:** Upload `Startup_Idea_Proposal.pdf`.
- [ ] **Upload Assignment 1:** Upload `Assignment_1_CSE3292.pdf`.
- [ ] **Submit Assignment 2 (Hardcopy):** Print Schema Diagram from `SRS_AND_ERD.md` / `src/db/schema.sql` and submit hardcopy to Sir.
- [ ] **Save Project Live Link:** Submit `https://automated-support-ticket-system.vercel.app`.
- [ ] **Bug Bounty (5 Peer Reviews):** Review 5 other-section groups after saving your live link.
- [ ] **Video Presentation:** Record max 2-minute promo video, upload to YouTube as **Unlisted**, and submit the link.
- [ ] **Paper (Google Docs):** Submit `https://docs.google.com/document/d/1uhZvYmlSZN3CTBdyTj5xqR2d2LSctksiveOhLoNzR1Q/edit?usp=drivesdk`. *(Optional +5 Bonus: compile `paper/paper.tex` + `paper/references.bib` in Overleaf and submit to arXiv if eligible.)*
- [ ] **Live Presentation:** Book 1 appointment slot (12 min, Camera ON) and use `Presentation_Slides_CSE3292.pdf` + `Speaker_Guide_Bangla_CSE3292.pdf`.
