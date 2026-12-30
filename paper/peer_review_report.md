# Initial Critical Peer Review Report

**Manuscript Title:** *TicketFlow: A Lightweight 3-Tier Automated Support Ticket System for Field-Ready IT Operations*  
**Reviewer Role:** Independent Academic Reviewer  

---

## Summary of the Manuscript
The authors present **TicketFlow**, a zero-dependency Node.js and SQLite web application (with PWA support) for managing IT and on-site support tickets. The system addresses a practical operational gap in small-to-medium organizations: informal verbal, phone, and walk-in support requests often go unrecorded, leaving technicians without proof of workload, location context, or resolution-time records. The implementation includes a 12-table 3NF relational schema, Role-Based Access Control (RBAC) with server-side isolation of private staff notes, three deterministic ticket-routing strategies, a background SLA escalation and 48-hour auto-close worker, and field-support metadata (location, asset tag, walk-in logging, resolution duration).

---

## Major Issues Identified
1. **Lack of Empirical Field Evaluation / User Study:**  
   The first draft focuses on system architecture and automated software tests but does not include a real-world organizational trial measuring actual reductions in resolution time, misrouted tickets, or user satisfaction before and after deployment.
   - *Action Required:* Clearly scope the **Results and Discussion** section to what is actually evidenced (87 automated unit/integration/security tests and deployment verification), avoid claiming unmeasured field-efficiency gains, and explicitly state empirical field evaluation as a limitation and future work.
2. **Oversimplified Comparison with Machine-Learning Ticket Routing:**  
   Existing literature (e.g., Mandal et al., 2018; Ramya et al., 2021) focuses on NLP/ML-based classification of unstructured ticket text. The draft must clearly distinguish between **NLP text classification** (for large enterprises with thousands of historical tickets) and **deterministic rule-based routing** (suited for small teams without labeled training datasets), rather than implying rule-based routing is universally superior.
3. **Serverless vs. Persistent Storage Trade-off:**  
   The deployment section mentions Vercel serverless hosting alongside SQLite. In serverless environments, local `/tmp` storage is ephemeral across cold starts and separate function instances do not share SQLite state or long-lived SSE streams.
   - *Action Required:* Explicitly document this architectural trade-off in Implementation and Limitations, distinguishing between stateless/ephemeral demo hosting (Vercel) and persistent single-node deployment (Docker/on-premise Node.js).

---

## Minor Issues Identified
1. **Table & Schema Precision:** Include a concise table summarizing the 12 normalized tables and their roles, and a second table summarizing the 87 automated tests by suite.
2. **Academic Tone & Restraint:** Avoid promotional phrases (e.g., "enterprise-grade", "revolutionary", "zero-setup perfection") and state technical properties neutrally.
3. **Citation Formatting:** Ensure every citation in the text matches `references.bib` using genuine DOIs and arXiv IDs without fabricated metadata.

---

## Revision Disposition
- **Addressed in Revised Paper:** Reframed Related Work to accurately contrast deterministic routing with ML/NLP approaches; restricted Results to verified automated test evidence (30 unit + 57 integration/security tests = 87/87 passing); added explicit discussion of ephemeral `/tmp` vs. persistent SQLite deployment; added structured tables for architecture, schema, and verification.
- **Cannot Be Fixed Without New Data (Flagged for Manual Verification / Future Work):** Real-world longitudinal evaluation with live IT staff and end-users (requires deploying in an active organization and collecting field metrics over several weeks).
