# Secret AI - UI/UX Redesign Proposal

## 1. Design Philosophy: "Cyber-Noir Intrigue"
The redesign aims to blend the classic 1930s political thriller aesthetic of the original game with the modern, high-tech nature of "AI" players. The result is a **Cyber-Noir** style—think *Blade Runner* meets *1984*.

### Core Pillars
*   **Immersive**: The interface should feel like a terminal or a war room table, not just a web page.
*   **Tension**: Use high contrast, shadows, and deliberate animations to build suspense.
*   **Clarity**: Despite the stylized look, game state and actions must be immediately readable.

## 2. Visual Identity

### Color Palette
*   **Backgrounds**: Deep Charcoal (`#0f172a`) to Void Black (`#020617`).
*   **Liberal (Loyalist)**: Electric Cyan (`#0ea5e9`) - representing logic, order, and the "good" AI.
*   **Fascist (Separatist)**: Neon Crimson (`#ef4444`) - representing chaos, danger, and the hidden threat.
*   **Hitler (The Anomaly)**: Toxic Purple (`#a855f7`) or Deep Blood Red - distinct from standard Fascists.
*   **Neutral/UI**: Slate Grays (`#475569`) for inactive elements; Amber (`#f59e0b`) for warnings and "Top Secret" stamps.

### Typography
*   **Headings**: *Courier Prime* (or similar monospaced typewriter font) for a "classified document" feel, or a bold, condensed Sans-serif like *Oswald* for impact.
*   **Body**: *Inter* or *Roboto Mono* for high readability on screens.
*   **Accents**: "Redacted" text effects (black bars that reveal text on hover).

### UI Components
*   **Buttons**:
    *   *Normal*: Solid fill with a 1px bright border. Sharp corners (no border-radius) to feel technical.
    *   *Hover*: "Glitch" effect (slight chromatic aberration or displacement) + fill color inversion.
    *   *Active*: Inner shadow, "pressed" mechanical feel.
*   **Cards/Panels**:
    *   "Glassmorphism" with a dark tint (frosted black glass).
    *   Thin, glowing borders that pulse slowly.
    *   Background texture: Subtle scanlines or noise.

## 3. Layout & Flow

### A. The Start Screen (The "Terminal")
*   **Concept**: A secure login terminal or a locked briefcase.
*   **Visuals**:
    *   Large, animated logo: "Secret AI" where the "AI" flickers.
    *   Background: Abstract data streams or a dim map of 1930s Europe with digital overlays.
*   **Actions**:
    *   Primary: "INITIALIZE PROTOCOL" (Start Game).
    *   Secondary: "DECRYPT ARCHIVES" (Rules/History).

### B. Main Menu / Setup (The "War Room")
*   **Transition**: When "Initialize" is clicked, the camera "zooms in" or the terminal "unlocks" to reveal the setup board.
*   **Layout**:
    *   **Left Panel (Mission Parameters)**: Game settings (Player count, timers). Styled like a checklist on a clipboard.
    *   **Center Stage (The Agents)**:
        *   Instead of a list, display players as **Dossier Cards**.
        *   Each card features the AI Model avatar (robot/spy icon).
        *   "Identity Unknown" stamps on their role cards.
    *   **Right Panel (Comms)**: API Key entry and TTS settings, styled as a "Communication Uplink" module.

### C. The Game Board (In-Game)
*   **The Table**: A 3D-tilted perspective or top-down view of a wooden table with digital overlays.
*   **Policy Tracks**:
    *   Liberal: Blue neon tubes that light up as policies are enacted.
    *   Fascist: Red warning lights or a "Doomsday Clock" aesthetic.
*   **Player Hands**: Cards appear as physical envelopes that slide up.

## 4. Animations & Micro-interactions
*   **Text Decoding**: When new text appears (e.g., game logs), use a "decoding" effect (random characters resolving into the final text).
*   **Hover Sounds**: Subtle mechanical clicks or hums (optional, if audio is enabled).
*   **Role Reveal**: A dramatic "scan" animation that sweeps across the card to reveal the role.
*   **Voting**: Ballot cards slide into the center; a "counting" animation tallies the votes with suspenseful pacing.

## 5. Accessibility
*   **High Contrast Mode**: Toggle to switch from "Cyber-Noir" to a clean, high-contrast black-on-white "Paper Mode".
*   **Screen Reader**: Ensure all custom ARIA labels are present for the "dossiers" and custom buttons.
*   **Motion Reduction**: Respect `prefers-reduced-motion` to disable glitch effects and heavy transitions.

## 6. Implementation Plan (Next Steps)
1.  **Setup Theme**: Update `tailwind.config.ts` with new colors and font families.
2.  **Create Base Components**: Build the `RetroButton`, `GlassCard`, and `GlitchText` components.
3.  **Revamp Page Layout**: Refactor `src/app/page.tsx` to implement the "Terminal" -> "War Room" flow.
4.  **Polish**: Add Framer Motion for transitions and animations.
