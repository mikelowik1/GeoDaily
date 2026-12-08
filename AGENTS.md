# AGENTS.md — dailyglobe.nl Engineering & AI Agent Guidelines

This document defines the architecture, invariants, and verification rules for AI coding agents working on **dailyglobe.nl**.

## 1. Identity & Brand Rules
- **Brand Name**: Always use `dailyglobe.nl` in UI, share cards, manifests, SEO metadata, and docs (PWA `short_name` is `DailyGlobe` to stay within the 12-character mobile home-screen limit).
- **Languages**: Full bilingual support in Dutch (`nl`) and English (`en`) via `src/data/i18n.ts`. Keep all Dutch geography terms accurate to official Dutch/SLO conventions.
- **No Unrequested AI Features**: Never add chatbots, LLM API calls, or "Ask AI" widgets unless explicitly requested by the user.

## 2. Core Functional Invariants
1. **Spoor-dle Exact Parity (`src/engine/spoordleLogic.ts`)**:
   - `SPOORDLE_ROUTES` in `src/data/spoordleRoutesData.ts` MUST preserve its exact 2,500-route order.
   - Daily route selection MUST use `START_DATE = 2026-08-14T00:00:00` (Day #1), seed format `DD-MM-YYYY`, 32-bit shift hash (`hash = charCode + ((hash << 5) - hash)`), LCG (`m = 0x80000000`, `a = 1103515245`, `c = 12345`), and draw-without-replacement (`splice`).
   - Always verify parity with `npx --yes tsx --test src/engine/spoordleLogic.test.ts`.
2. **Deterministic Daily Seeds**:
   - Every daily game and `Mini Daily 5` must remain 100% deterministic for a given `YYYY-MM-DD` date across clients and offline prefetches.
3. **Storage Backwards Compatibility**:
   - Never break existing `atlas_spoor_*` or `spoordle_*` `localStorage` keys.

## 3. PWA, SEO & Web Agent Governance
- **PWA (`vite.config.ts`)**: Maintain `registerType: 'autoUpdate'`, valid `192x192` + `512x512` (`any`) + `512x512` (`maskable`) PNG icons, `apple-touch-icon.png` (180x180 PNG), `short_name` ≤ 12 chars, and `navigateFallbackDenylist` excluding `/api/`, `/ws`, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, and `/.well-known/`.
- **SEO (`index.html`, `src/utils/seo.ts`, `public/sitemap.xml`)**: Keep title 30–60 chars, meta description 120–160 chars, canonical URLs, OpenGraph/Twitter tags with `og-image.png`, and valid JSON-LD structured data.
- **Crawler & AI Agent Rules (`public/robots.txt`, `public/llms.txt`, `public/llms-full.txt`, `public/.well-known/agent-rules.json`)**: Keep public discovery open for search & citation agents while disallowing private rooms (`/api/v1/matches/*`, `/api/v1/leagues/*`, `/ws`).

## 4. Verification Commands
- Unit tests: `npx --yes tsx --test src/engine/gameLogic.test.ts src/engine/spoordleLogic.test.ts src/utils/seo.test.ts`
- Type check: `npm run lint` (`tsc --noEmit`)
- Production build: `npm run build`
- Dev server: `npm run dev` (Express + Vite middleware on port 3000)
