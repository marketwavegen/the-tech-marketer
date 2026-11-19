# Design system source (copy)

Source files of the Claude "Design System" artifact for The Tech Marketer
(https://claude.ai/artifact/BMTKg9V3EJQTL1bAqAdibM, private to the Claude account that made it).
Copied 2026-11-19 so any account or agent can use the brand rules without access to that artifact.

- `tokens.json`: colour (light and dark), type scale, spacing, radius, shadow. Source of truth for values.
- `README.md`: brand book (colour, type, layout, do-not rules).
- `components/*/README.md` and `preview.html`: rules and static previews for Header, MobileMenu, LeadStory, StoryRow, ArticleHeader, Button, Cover. Previews load the logo from the artifact's `/_blob/...` URL, so open them there, or replace that `src` with `/logo.png`.
- This copy can drift from the artifact. If both change, reconcile by hand and note it in HANDOFF.md.
