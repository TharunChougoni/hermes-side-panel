# Amos Side Panel Project Summary

This document summarizes the changes, visual enhancements, and technical bug fixes implemented to transform the side-panel client into the premium, space-themed **Amos Agent** companion.

---

## 1. Rebranding & Theme Visuals
* **Amos Rebranding**: Rebranded the entire interface from Hermes to **Amos** across all visible tags, composer placeholders (`Ask Amos...`), and model selector badges (`Amos-1`).
* **Rust API Compatibility**: Maintained the underlying Tauri backend Rust command name (`ask_hermes`) in `hermesAdapter.ts` to ensure compatibility and prevent connection breakage.
* **Retro ASCII Rocket Art**: Designed and embedded a retro space-rocket ASCII art component inside the welcome view, printing "A M O S" vertically inside the rocket frame.
* **ASCII Starfield Backdrop**: Configured a subtle, repeating starfield pattern behind the message viewport at very low opacity (`0.03`) and `z-0` layout depth to complete the cosmic space theme.

---

## 2. Chat Layout & Component Aesthetics
* **Indigo Glass User Bubbles**: Wrapped user messages in translucent indigo glass cards (`bg-indigo-950/65 backdrop-blur-md border border-indigo-500/35 text-indigo-100`) styled with highly rounded corner radii (`rounded-[20px]`).
* **Right Margin Padding Gutter**: Added padding and right-gutter layout positioning (`mr-2`) to user message blocks, keeping them aligned neatly near the right edge while preventing them from touching the window bezel.
* **Glassmorphic Selector Badge**: Styled the active LLM indicator inside the composer as a premium glassmorphic indigo tag (`bg-indigo-500/10 text-indigo-300 border border-indigo-500/20`) featuring a pulsing sparkle icon.
* **Full-Screen Workspace**: Completely removed the legacy collapsible sidebar, its toggle button assets, and structural padding states from `main.tsx` so the chat interface fills the window cleanly.

---

## 3. LaTeX Math & Syntax Highlighting
* **LaTeX Formulas Fix**: Integrated `remark-math` and `rehype-katex` to support math equation typesetting (inline like $f(x)=x^2$ and blocks like $$x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$$).
* **Reset Style Override Fix**: Adjusted the CSS loading order in `main.tsx` to load `./styles.css` (Tailwind base presets) *before* loading `katex/dist/katex.min.css`. This prevents Tailwind's base font/layout resets from overriding KaTeX layout and alignment classes.
* **Syntax Highlighted Comments**: Integrated `rehype-highlight` and configured `github-dark.css` stylesheets to apply syntax coloring to code blocks, making comments (`# ...` and `// ...`) and code keywords stand out in contrasting dark-mode tones.

---

## 4. File Attachment Previews
* **File-Type Specific Icons**: Overhauled the attachment thumbnail builder in `src/components/assistant-ui/attachment.tsx` to render custom, color-coded file icons matching extension groups (e.g., green for spreadsheets, emerald for JSON/code, rose for video, red for PDF, amber for zip archives) rather than a generic text document icon.
* **Square Preview Box styling**: Removed the Radix Avatar fallback wrapper which forced file icons into circular clips, resolving the double-border "circle-within-a-square" preview bug.

---

## 5. Visual Tool Cards & Interactive Actions
* **Custom Tool UI Cards**: Defined responsive visual cards in `custom-tools.tsx` to render structured tool executions:
  1. **Weather (`get_weather`)**: Displays forecast stats (temperature, humidity, wind speed, condition string) alongside modern weather icons.
  2. **Calculator (`evaluate_math`)**: Displays formula expressions and mathematical result values.
  3. **Sandbox Terminal (`execute_code`)**: Shows a mock developer terminal wrapper displaying script inputs, exit codes, and output text.
* **Text-to-Speech (TTS)**: Registered native `WebSpeechSynthesisAdapter` hooks and added Speak / Stop controls to the assistant action bar in `thread.tsx`.
* **User Feedback Channel**: Configured active styling and button handlers for Thumbs Up / Thumbs Down ratings to log responses in the mock feedback adapter.

---

## 6. Code Copy Button & Double-Border Fix
* **Missing Header Cause**: `rehype-highlight` inserts formatting newlines within `<pre>` wrappers, shifting the `<code>` child. The old code block detector assumed the `code` tag was strictly at index 0 and evaluated to `false`, omitting the copy header.
* **Finding the Code tag**: Updated the `<pre>` custom component in `markdown-text.tsx` to search dynamically through all children for the first valid React element (`codeElement`).
* **Double-Border Nesting Fix**: Because we bypassed the default `pre` component, the core library's `IsMarkdownCodeBlock` context provider was not rendered. The inner custom `code` component evaluated `useIsMarkdownCodeBlock` as `false` and styled the block text as inline code (adding grey borders and backgrounds).
* **React Prop Propagation**: Injected `isCodeBlock: true` onto the cloned `codeElement` inside the `pre` component using `React.cloneElement`.
* **Tailwind Reset Overrides**: Configured the `code` component to read the injected prop and apply `!bg-transparent !p-0 !border-0` to suppress all inline styling when inside a code block, removing the nested border.
* **Header Alignment**: Removed the `mt-2.5` top margin from `CodeHeader` so it aligns flush with the outer card wrapper.

---

## 7. Layout Spacing Fixes
* **Reasoning Separator Margin**: Added `className="mb-4"` to the `group-chainOfThought` container wrapper inside `thread.tsx`. This adds a clean `1rem` vertical spacing separating the Reasoning/Tool Call blocks from the subsequent text message body.

---

## 8. Standalone Desktop Build
* **Tauri Desktop Compilation**: Successfully compiled the Tauri Release desktop application packaging all compiled assets.
  * **Executable Path**: `src-tauri/target/release/hermes-side-panel`
* **Forced Mock Mode**: Integrated a `FORCE_MOCK` flag in `hermesAdapter.ts` that bypasses Rust invokes inside the Tauri desktop client, allowing you to visually verify all custom cards, LaTeX math, and tool workflows directly in the native side panel without active backend API connections.
