---
version: 1
slug: "src-app-auth-layout-tsx"
primary_target: "src/app/(auth)/layout.tsx"
related_targets: ["src/components/auth/auth-visual.tsx","src/components/auth/auth-card.tsx"]
---

# Auth pages (login, register, forgot/reset password)

Scope: src/app/(auth) layout and its pages. Mode: Operate (sign in or create an account, then leave).
Audience: Vietnamese Japanese learners returning to study or signing up. Constraints: keep all copy, form behavior, Google sign-in, WCAG 2.1 AA, light and dark themes.

## Direction contract

THESIS: Signing in is a threshold into the study path. The page refuses the lone centred card on blank paper; it splits into a photographic scene of a path leading in, and a quiet, left-aligned form.

OWN-WORLD: The app's established world: washi ground, ai-iro indigo primary, shu vermilion seal logo, Be Vietnam Pro with Noto Sans JP. The photo panel is a rounded inset print (2rem radius at lg+, 1.5rem below; 12px margin) with indigo dusk at the top and deep ink at the foot.

STORY: The visitor recognises Longtime by its seal and proverb, reads one line of why (learn a little each day), and signs in or registers without distraction.

FIRST VIEWPORT: Desktop: left half (54% at xl) the Yasaka pagoda photo, 継続は力なり set vertically with furigana in the top-left sky, caption and credit at the foot. Right half: logo and theme toggle in a header row on the same 25rem column as the form (one left edge), form column max 25rem, vertically centred, submit button fully in view. Mobile: header, then a 176px photo band with the proverb in one line, then the form.

FORM: Split-screen auth, pinned by the user. seed: none (pinned) "chia thành 2 khung hình, 1 bên hình ảnh, 1 bên login"; photo of Japan and image left / form right chosen by the user.

Signature motion: the photo settles from 1.06 scale; the vertical proverb is inked top to bottom with clip-path. Both disabled under reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
