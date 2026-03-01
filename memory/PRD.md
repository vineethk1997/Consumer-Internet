# AI-Powered Book Discussion Platform PRD

## Original Problem Statement
Build an AI-powered book discussion platform where users can join genre communities, create book pages, write discussion posts, upvote/downvote posts, and see posts ranked by votes. On book creation, trigger an AI call to generate a 120-word summary and 3 discussion questions (stored once, no regeneration). Include email/password auth, genre selection (Philosophy, Fiction, Psychology, Law), book page with summary/questions/posts, voting (one vote per user), and a basic user profile showing user posts. UI should be minimal, clean, mobile-first, single-column, with no complex animations. Do not build notifications, real-time updates, moderation, streaks, or admin dashboards.

## Architecture Decisions
- Frontend: React (CRA) + React Router + TailwindCSS + Shadcn UI components (customized for sharp, editorial look).
- Backend: FastAPI with JWT auth and MongoDB via Motor.
- AI: Emergent Integrations LlmChat using OpenAI GPT-4o with EMERGENT_LLM_KEY, invoked only on book creation.
- Data model: users, books (with AI summary/questions), posts (with vote counts), votes (one per user/post).
- Seed data: Demo users/books/posts added on startup if DB is empty.

## What’s Implemented
- Email/password auth (register/login) with JWT and session persistence.
- Genre selection flow (Philosophy, Fiction, Psychology, Law) that filters the home feed.
- Book creation with AI summary + 3 discussion questions stored in DB.
- Book detail pages showing AI summary, questions, posts, post creation, and edit-only post updates.
- Voting system (upvote/downvote, one vote per user) with score-based sorting.
- Home feed showing ranked discussions by vote score.
- Profile page showing user posts with refresh capability.
- Seeded demo content and demo credentials.

## Prioritized Backlog
### P0
- None (core flow complete).

### P1
- Add lightweight search for books/posts.
- Show user vote state (highlight up/down vote) in feed and book page.
- Allow users to update profile display name.

### P2
- Add pagination for feeds and posts.
- Add per-genre book listing page.
- Export book discussions as shareable summaries.

## Next Tasks
- Add search and vote-state UI enhancements.
- Improve profile settings and optional avatar.
- Add pagination for better scalability.
