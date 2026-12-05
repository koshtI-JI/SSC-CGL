# Group Mock Tests & Friends Test Room Guide

## Overview
Attempt the exact same locked question paper alongside cohort members or invited friends in two modes:
- **Live Synchronized Room**: All participants gather in a real-time WebSocket lobby, mark **Ready**, and start together with a server-authoritative countdown timer.
- **Challenge Mode (Async)**: Participants attempt the locked paper on their own schedule before the room deadline and compare scores on the Group Leaderboard.

## Creating a Room (Host)
1. Open **Group Mock Tests** from the top navigation or Dashboard hero strip.
2. Click **Create Group Test**.
3. Choose Title, Session Mode (`Live Synchronized Room` or `Challenge Mode`), Paper Scope (`Mixed / Full Mock`, `Sectional Subject Mock`, or `Exact Micro-Topic Mock`), Question Count, Duration, and Max Friends.
4. Click **Create Private Room** to receive an 8-character Room Code (e.g., `NY63-B2JE`) and a one-click **Copy Invite Link** (`?groupRoom=CODE`).

## Joining a Room (Friend)
1. Open the invite link or go to **Group Mock Tests -> Join with Room Code**.
2. Enter the 8-character code and click **Join Room**.
3. Click **Mark Ready** in the lobby. Your status appears instantly in the host's lobby via live WebSocket sync.

## Taking & Completing the Group Exam
- When the Host clicks **Start Synchronized Group Test**, every participant receives the start event and enters the TCS iON Exam Engine with the exact same locked paper and server-aligned deadline (refreshing the page never resets the timer).
- Selections remain private during the test; duplicate submissions are blocked by the server (`409 Conflict`).
- Once submitted, canonical exam scoring (`+2 / -0.5` or configured rules) ranks everyone on the **Group Leaderboard** with deterministic tie handling (Score -> Accuracy -> Faster Time).
