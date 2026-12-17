# Dear Tomorrow — Our Story and keepsakes

The homepage flows from the animated newspaper desk into the dedication at `/#our-story`. A centered watercolor leads into a single column of text. The optional song follows the closing line. The four illustrated links at `/#keepsakes` lead to Letters, Memory Books, Memory Tree and Journey Letters.

Edit the letter as plain paragraphs inside `AboutKeepsake` in `src/components/home-opening/our-story.tsx`. When at least six lines fit below the painting, it stays in view until the last three lines approach. Ink warms near the portrait and cools as the eyes leave. Short screens let the painting scroll normally. Reduced motion, forced colors, and browsers without the required CSS effects get a static, fully readable letter.

The shared desktop header groups the four workspaces under Keepsakes. The mobile menu lists them directly. The old `/about` address redirects to the dedication. The retired `/how-it-works` address redirects to `/privacy#storage-and-backups`, which is also linked from the homepage, footer and creation dialog.

## Archived walkthroughs

The original silent recordings and phone crops remain under `public/guide`. The site no longer loads them.

| Chapter | What the recording shows | Duration |
| --- | --- | ---: |
| [Letters](../public/guide/letters.mp4) | Write on paper, change the stationery and wax, seal the envelope, and open the finished letter | 27.5 s |
| [Memory Tree](../public/guide/memory-tree.mp4) | Plant a seed, save a dated memory, watch the illustrated tree grow, and select a leaf to read its story | 28.0 s |
| [Memory Books](../public/guide/memory-books.mp4) | Choose a cover, add writing and place a photo in Studio, open the cover, and turn a real page | 29.0 s |

## Watercolor keepsake

The original lossless WebP supplies both the still painting and eight decorative layers. Complementary masks blend six local areas into the fixed painting, including parts of both blossoms, individual petals, an upper bud, and a hair curl. Two detached petals have their own clipped outlines. The eyes, lids, lashes, and brows stay on the fixed layer. The layers have independent timings, pause offscreen or in a hidden tab, and resume from the same position. Reduced motion displays the original still artwork.

The optional player plays Elena Blinova’s violin cover of “Javeda Zindagi” in the page. Playback starts on request, and the supplied recording is trimmed by 22 seconds. The preview uses the ignored asset at `public/about/javeda-zindagi.mp3`. A build without that asset omits the song card. Provide a recording cleared for public distribution at that path before building a public deployment with the player.

The music remains off until the visitor chooses Play song.

## Verification

- Review the full-page layout at 1440, 820, 390, and 320 pixels wide. The page uses the original story text, keeps the shared navigation and footer, and places the keepsake under the painting.
- Check the protected eye and brow regions at different animation phases, including before and after the loop boundary. Scroll the artwork out of view and back to verify that its decorative motion resumes from its paused position.
- With reduced motion enabled, verify that the SVG shows the still artwork. Use the keyboard or touch to start the recording, pause it, and resume from the same point.
