<!-- mcp-name: io.github.sat0oshi/infoprodia -->
<p align="center">
  <a href="https://infoprodia.com"><img src="assets/banner.png" alt="Infoprodia: plug pro AI creation methods into any AI app" width="100%"></a>
</p>

<p align="center">
  <a href="https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Infoprodia&connectorUrl=https%3A%2F%2Finfoprodia.com%2Fmcp"><img src="https://img.shields.io/badge/Add_to-Claude-D97757?style=for-the-badge&logo=anthropic&logoColor=white" alt="Add to Claude"></a>
  <a href="https://cursor.com/en/install-mcp?name=infoprodia&config=eyJ1cmwiOiJodHRwczovL2luZm9wcm9kaWEuY29tL21jcCJ9"><img src="https://img.shields.io/badge/Add_to-Cursor-000000?style=for-the-badge&logo=cursor&logoColor=white" alt="Add to Cursor"></a>
  <a href="https://insiders.vscode.dev/redirect/mcp/install?name=infoprodia&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Finfoprodia.com%2Fmcp%22%7D"><img src="https://img.shields.io/badge/Add_to-VS_Code-0098FF?style=for-the-badge&logo=visualstudiocode&logoColor=white" alt="Add to VS Code"></a>
  <a href="https://infoprodia.com"><img src="https://img.shields.io/badge/Get_access-infoprodia.com-FF2D95?style=for-the-badge" alt="Get access"></a>
</p>

# Infoprodia

**Infoprodia is a remote MCP connector that gives your AI the tested methods of a professional AI creator.** You give a vague idea ("an ad for my candle brand", "a 3D site for my studio", "a viral short about AI tools"). Your AI picks the right method, fills in every detail and hands you the finished result: final prompts with settings, code, a website, an MP4, an app ready for the stores.

It works everywhere an MCP server can be installed: Claude (web, desktop, Claude Code), ChatGPT, Cursor, VS Code, Codex, Gemini CLI, Windsurf, Antigravity, Zed and any other MCP client.

```
https://infoprodia.com/mcp
```

## What's inside

| | |
|---|---|
| **268 step-by-step methods** | AI video (Seedance 2, Kling, Veo 3, Higgsfield), ads, UGC, real estate films, music videos, 3D websites, landing pages, iOS and Android apps, games, Claude skills, custom GPTs, business |
| **20+ Claude skills** | Short factory (one sentence to a finished 9:16 MP4), ui-motion (app and product films with sound), motion design in 12 styles, video editing, website recreation, hooks, captions, carousels, thumbnails… |
| **209 prompt codes** | Lighting, camera, style and format codes for image and video prompts |
| **Tested prompt library** | Hundreds of image and video prompts that already work, searchable by your AI |
| **6 website templates** | Complete, animated sites your AI adapts to your brand |
| **New methods every month** | They land in your AI automatically, nothing to reinstall |

The methods come from an AI filmmaker selected and awarded at international AI film festivals, whose AI shorts (with his community) passed 100 million views.

## Free Claude skill: ui-motion-lite

[`skills/ui-motion-lite`](skills/ui-motion-lite) is a free Claude skill from Infoprodia: motion design films for apps and products (SaaS launch, app demo, animated UI card) in 2 looks, night (16:9) and pop (9:16), with sound effects. Your AI writes the film in HTML and renders it to MP4, no video generator needed. Copy the folder into your skills and ask *"Make an app demo film for my SaaS in the pop style"*.

## How it works

<p align="center"><img src="assets/claude-chat.jpg" alt="Claude using Infoprodia to plan a video ad" width="720"></p>

1. **Plug it once.** One click in Claude, Cursor or VS Code, or paste the address in any MCP app. Sign in with your email and the 6-digit code you receive.
2. **Say what you want.** No questionnaire. Your AI calls `start_project`, gets the best method, the house prompt structures, the matching skills and tested prompts.
3. **Get the result.** Your AI executes the method itself and delivers the finished work, then suggests two upgrades.

For realistic AI video, connect [Higgsfield](https://pim.ms/higgsfliedAI) next to Infoprodia: Infoprodia plans the shots and writes the prompts, Higgsfield generates them right in the chat with your credits. Motion design, websites and apps are built by your AI in code, no outside tool needed.

## What people make with it

<p align="center">
  <img src="assets/motion-styles.jpg" alt="12 motion design styles rendered in code" width="720">
</p>
<p align="center">
  <img src="assets/demo-villa.jpg" width="24%"> <img src="assets/demo-samara.jpg" width="24%"> <img src="assets/demo-headset.jpg" width="24%"> <img src="assets/demo-horizons.jpg" width="24%">
</p>

## Install

**One click:** use the buttons at the top of this page (Claude, Cursor, VS Code).

**ChatGPT (Plus or Pro):** Plugins → Add → Add custom MCP server → Name `Infoprodia`, URL `https://infoprodia.com/mcp` → tick the box → Create as plugin.

**Claude Code:**

```bash
claude mcp add --transport http infoprodia https://infoprodia.com/mcp
```

**Any other MCP client** (Codex, Gemini CLI, Windsurf, Antigravity, Zed…):

```json
{
  "mcpServers": {
    "infoprodia": { "url": "https://infoprodia.com/mcp" }
  }
}
```

**Or paste this to your agent:**

> Install the remote MCP server Infoprodia (http transport) at https://infoprodia.com/mcp under the name infoprodia, then start the sign-in.

Full guide with screenshots: [infoprodia.com/welcome](https://infoprodia.com/welcome)

## Tools

| Tool | What it does |
|---|---|
| `my_plan` | What your plan (free or full) lets you create, with examples |
| `save_brand` | Saves your brand once (name, colors, fonts, tone, logo, audience) so every creation uses it |
| `start_project` | Start any creation from a vague idea: best method, prompt structures, skills, templates, tested prompts |
| `save_project` / `resume_project` / `list_projects` | Your projects follow you: start in Claude, continue in ChatGPT or Cursor where you stopped |
| `choose_model` | Up-to-date guide to AI video models (Seedance 2.5, Kling 4.5, Veo 3.1, Muse Video 2, HappyWan...) to pick the right one for each shot |
| `convert_prompt` | Rewrite a video prompt from one model to another (longer takes, cheaper credits) |
| `analyze_reference` | Same style as a video, ad, site or track you love, rebuilt for your product |
| `expand_campaign` | One validated creation becomes a full campaign: vertical cuts, hooks, landing page, posts, emails |
| `search_methods` / `list_methods` / `get_method` | Find and open a method |
| `prompt_codes` | Image and text prompt codes |
| `prompt_library` | Tested image and video prompts |
| `get_skill` | Install or follow a Claude skill |
| `get_template` | Download a complete website template |
| `get_file` | Download a file attached to a method |

Slash commands (in apps that show MCP prompts): `ad`, `ugc`, `site`, `launch-pack`, `copy-style`, `resume`.

## Pricing

- **€29 / month**, cancel anytime
- **€99 lifetime access**, limited offer
- **Free plan**: sign in with your email, unlock 3 premium methods of your choice (they stay unlocked) and use the ui-motion-lite skill (motion design for app and product videos, 2 styles with sound effects). No card.

Get access at **[infoprodia.com](https://infoprodia.com)**. Sign-in is by email (OAuth 2.1, revocable, works on several devices).

## FAQ

**Does Infoprodia generate the videos itself?** For motion design, yes: your AI writes the animation in code and exports an MP4. For realistic AI video, Infoprodia plans every shot and writes the prompts; connect Higgsfield to generate them in the chat, or paste them into your video tool.

**Which languages?** The site and setup guide are in English, French, Spanish, Italian, German and Portuguese. Your AI answers in your language.

**Is the server code open source?** No. This repository is the public home of Infoprodia (docs, install, registry metadata). The server is hosted at `https://infoprodia.com/mcp`.

---

© 2026 Infoprodia. All rights reserved. Contact: contact@karimchisu.com
