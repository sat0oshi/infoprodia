# ui-motion-lite: free Claude skill for app and product motion design

Turn a product interface into a motion design film (SaaS launch, app demo, feature film, animated UI card) with sound effects, written by your AI in HTML and rendered to MP4. No video generator, no After Effects.

This is the free edition of the `ui-motion` skill by Karim Chisu. It ships 2 complete looks with measured example films:

| Look | For | Format |
|---|---|---|
| `night` | dark developer or SaaS tool, dashboards | 16:9, X and LinkedIn |
| `pop` | bright consumer app, feed films | 9:16, TikTok and Reels |

Inside: the kit (parts, motion helpers, icons, fonts under OFL), the two looks, their example films (`examples/<look>/index.html` + `SHOTS.md`), the sound, framing and measuring scripts, and the core references.

## Install

- **Claude (app or web):** zip the `ui-motion-lite` folder and add it as a custom skill in Settings → Capabilities → Skills.
- **Claude Code:** copy the folder to `~/.claude/skills/ui-motion-lite/`.
- **Other agents:** point them to `SKILL.md` and let them follow it.

Then ask: *"Make an app demo film for my SaaS in the pop style, with sound effects."*

Rendering uses an HTML-to-video tool such as HyperFrames or Remotion (see `SKILL.md`).

## Want the full skill?

The full `ui-motion` (5 looks: night, pop, editorial, swiss, glass, plus the drawn phone, transformation effects, illustrated scenes and brand-film recreation) and 20 other Claude skills come with [Infoprodia](https://infoprodia.com), a remote MCP connector that plugs 170+ tested AI creation methods into Claude, ChatGPT and any MCP app. The free plan includes this skill and 3 premium methods of your choice.

© Karim Chisu. Free to use for your own projects, personal or commercial. Fonts are under the SIL Open Font License (see `kit/fonts/`).
