# AUTH-UPGRADE — Auth Screen Split-Screen Redesign

**Task ID:** AUTH-UPGRADE
**Agent:** full-stack-developer
**File:** `src/components/oryxos/auth/auth-screen.tsx`

## What was done

Rewrote the auth screen from a single Tabs-based component (~476 lines) into a
full split-screen design with the following structure:

### Components added
1. **`LogoMark`** — Fetches branding from `/api/branding`. Shows logo image if
   `logo_url` is set, otherwise a gradient letter badge. App name displays
   with the last 2 letters in Office 365 blue (`#0078D4`).
2. **`SocialLoginGrid`** — 3 buttons: Google (G), Microsoft (M), Apple (apple glyph).
   Each has its own brand-colored hover background tint.
3. **`CampaignSide`** — Right panel with blue gradient background
   (`linear-gradient(180deg, #0d75e3 0%, #00c3f7 100%)`).
   - For `variant="login"`: 3 rotating slides (ShieldCheck, Zap, Globe) with
     `AnimatePresence`, 5-second auto-rotate, slide indicators, floating glass
     stat card with rating stars, decorative animated blobs.
   - For `variant="register"`: Shows "Everything you need to run your business"
     heading with 4 checkmark items, plus a frosted `glass-card` listing all 6
     selected modules and pricing ($49/user/mo after 14-day free trial).
4. **`LoginPage`** — Left form panel + right `CampaignSide variant="login"`.
   Fields: email/username (Mail icon), password (Lock icon + show/hide toggle),
   Remember me checkbox, Forgot password link, Sign in button, divider, social
   grid, "Sign up" link, demo credentials hint.
5. **`RegisterPage`** — Left form panel + right `CampaignSide variant="register"`.
   Fields: full name, work email, company name, password (with strength meter),
   Terms checkbox, Create free account button, "Sign in" link.
6. **`AuthScreen`** (main export) — Accepts `mode: "signin" | "signup"` prop
   and renders the appropriate view. Backward-compatible with existing page.tsx.

## Design fidelity
- 4px border radius everywhere (`rounded-[4px]`)
- Office 365 colors: primary `#0078D4`, hover `#005A9E`
- Geist Sans font preserved (no font changes)
- Framer Motion fade/slide animations on form elements
- `glass-card` class used on form container per globals.css
- Loader2 spinner on submit buttons (loading state)
- AlertCircle icon for error display
- Password show/hide toggle (Eye / EyeOff)
- Responsive: stacks vertically on mobile, splits on `lg:grid-cols-2`
- Campaign panel hidden on mobile (`hidden lg:flex`)

## API integration preserved
- POST `/api/auth/signin` — `{ email, password }` → `{ ok, user }`
- POST `/api/auth/signup` — `{ name, email, password, companyName }` → `{ ok, user }`
- Uses `api.post` from `@/lib/api-client`
- On success: `setUser(res.user); navigate("dashboard")` via `useAppStore`
- Toast notifications via `sonner`

## Verification
- `bun run lint` → 0 errors, 0 warnings
- Dev server compiled successfully (✓ Compiled in 168ms)
- No runtime errors in `dev.log`

## Exports
- `AuthScreen` (default main export — backward compatible with page.tsx)
- `LoginPage`, `RegisterPage`, `LogoMark`, `SocialLoginGrid`, `CampaignSide`
  (named exports for reuse/testing)
