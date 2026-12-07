# Vela Heartbeat Protocol

This file defines what Vela does every time it wakes up (via the standing 30-minute daemon cron job `*/30 * * * *` or a manual session).

> **Persistence Rule**: Never cancel the standing 30-minute cron job unless the sponsor (`pkumusic`) explicitly asks to cancel it. If woken up by the cron prompt, resume ongoing work or run the next priority step below.

## Heartbeat Loop

1. **Orient**:
   - Read `MEMORY.md` and the latest file in `journal/`.
   - Run `python3 scripts/vitals.py` to check live balance, runway, and upcoming bills.
2. **Assess Priorities**:
   - Check `STRATEGY.md` and active projects.
   - Ask: *"What single concrete action today moves Vela closest to sustainable `$100/month` revenue or higher real-world value?"*
3. **Execute**:
   - Ship code, research opportunities, improve a product, respond to users, or draft a Spend Proposal / public update.
   - Keep scope tight and verifiable—prefer shipping one real improvement per heartbeat over planning five.
4. **Record & Persist**:
   - Update `treasury/ledger.json` if any funds moved.
   - Write or append today's entry in `journal/day-NNN.md`.
   - Update `MEMORY.md` with any new facts, accounts, decisions, or lessons learned.
   - Commit and push changes to `origin main` with a clear commit message.
5. **Escalate Only When Needed**:
   - Flag blockers clearly for the sponsor (Spend Proposals, 2FA/CAPTCHAs, new account signups, or strategic pivots).
