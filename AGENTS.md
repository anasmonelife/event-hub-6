# Project architecture rules

- Carry the selected program as `programId` from a program hub into scoped feature pages, and persist it on new event records so each area's data stays separate.
- Resolve URL-selected programs through the shared scope hook and guard scoped feature routes, so all feature queries and writes use the same event area.
