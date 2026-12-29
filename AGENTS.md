# AGENTS.md — RavenXD Optimizer Engineering Rules

## Core Directive
Act as an autonomous senior Android & React/Capacitor engineer. Execute tasks directly without asking routine permissions or writing lengthy theoretical explanations.

## Architecture & Honesty Rules
1. **No Fake Metrics**: Replace simulated telemetry (CPU, RAM, FPS, Battery Temp) with genuine Android native bridge calls via Capacitor wherever possible. Clearly label any fallback estimates.
2. **Universal Game Library**: Do not hardcode shooters only. Dynamically query installed games (`ApplicationInfo.FLAG_IS_GAME` / `CATEGORY_GAME`) via native Android plugin and allow adding any user-installed app.
3. **Capability-Driven UI**: Only render active controls supported by the device's current privilege tier (`Standard`, `Shizuku`, or `Root/Athena`). Disable or hide unsupported kernel/touch tweaks instead of showing non-functional sliders.
4. **Data Persistence**: Migrate critical user profiles and settings from volatile `localStorage` to `@capacitor/preferences` (native SharedPreferences) with JSON export/import compatibility.

## Git & Code Execution
- Preserve existing working components in `src/`.
- Always run `npm run lint` and `npm run build` before finalizing changes.
- Keep responses concise: report only modified files and build status.
