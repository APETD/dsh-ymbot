---
description: 'Read WeCom group chats and direct messages, switch bots, search chats, and send messages from DSH; anything that really posts asks for your confirmation first.'
kind: 'package-bundle'
---

# YuanmeiBot workspace

[![check](https://github.com/APETD/dsh-ymbot/actions/workflows/check.yml/badge.svg)](https://github.com/APETD/dsh-ymbot/actions/workflows/check.yml) [![license: MIT](https://img.shields.io/badge/license-MIT-16745b.svg)](LICENSE)

[中文](README.md) | English

Once installed you can work with WeCom customer groups and contacts straight from DSH: read recent messages, post text, images or link cards, schedule a send for later, and register follow-up reminders for colleagues — without switching back to the browser.

## Install

Two ways; either one works.

**Local directory (simplest)**: download this repository, open **Plugins → Add plugin** in the sidebar, and pick the repository directory. You will see “YuanmeiBot workspace” in the plugin list, with an MCP client row underneath it.

**From GitHub**: hand `github:APETD/dsh-ymbot` to the plugin manager; it pulls the same package straight from the repository.

## The panel

Once installed, a **YuanmeiBot** entry appears in the left sidebar:

- **Left column**: group chats and direct messages ordered by their latest message, with a kind tag and a preview; filter by **All / To reply / Groups / Direct**, and search by name, message or conversation ID
- **Bot switcher**: when the token covers several bots, switch at the top of the left column; both reads and sends target the selected bot
- **Right column**: recent messages of the selected conversation; **Refresh** re-reads them, and loading, empty and failed states each have their own feedback and retry action
- **Send**: **Send** opens a confirmation bar above the composer naming the conversation and bot, and only the separate **Confirm send** button posts; the composer is read-only while sending. The queued notice stays visible and does not claim delivery
- **Drafts**: switching conversations or bots stores a draft per conversation and restores it when you return; a successful send clears it
- **Draft a reply with AI**: starts an AI session with the conversation, bot and `robot_id`; it drafts only and never sends

The panel and the agent's tool calls take different paths: the panel carries its own confirmation bar, while tool calls are gated by the DSH approval dialog.

## What it does

- **Read**: list connected bots, groups and contacts, page through recent messages, search message history by keyword, and look up a group roster.
- **Send**: post text, images and link cards to a group or a direct chat, or schedule a message for a future time.
- **Track**: register a due-time reminder for a colleague (arrival, submission, follow-up). It fires in the group, and the confirmation word closes it automatically.
- **Ask**: if the workspace has an AI knowledge base, ask it directly and get an answer with citations.

## Sending asks first

Anything posted to a real conversation (group or direct) cannot be taken back, so every action that **actually sends** — text, image, link, scheduled send, task creation, task confirmation or cancellation — raises a confirmation and waits for your approval.

Read-only actions (listing bots, paging messages, searching, reading a roster, listing tasks) run straight away.

## Getting started

1. **Issue a token** in YuanmeiBot: open the workspace → **个人中心 (Profile) → MCP 接入 (MCP access) → issue a long-lived token**. Grant at least “read”; add “send” if you want DSH to post messages.
2. **Store the token in DSH**: open Settings → Credentials, create a key named exactly as below (it is a fixed name — a typo means no connection), and paste the token as its value.

   ```text
   YUANMEI_MCP_TOKEN
   ```

   The token lives only in DSH credentials. It is never written into this plugin's configuration and never appears in the conversation log.

3. **Open a new session** and ask “which bots do I have?”. If it lists them, you are connected.

Without a token the plugin simply waits — it will not fail your DSH startup — and connects by itself once the credential is present.

## Limitations

1. **Network access to chatbot.apetd.com is required.** Offline, the plugin stays installed but its tools are unusable.
2. **The token is shown once.** Reissue it if lost; the old one stops working immediately. A token issued from the test space can only touch test groups, and reading messages requires an explicit conversation.
3. **Sending is queued**, not instant. An account may hold up to 100 pending sends, and platform throttling and account authorization still apply.
4. **Only the latest ~500 messages are kept.** Long-term archiving needs the event callback API.
5. **Voice, video and file messages** are supported only by cloud-connected bots; Windows-hosted bots reject them.
6. **The panel lists every conversation first, then fills in each latest message** (that second step can take a few seconds on large accounts). You can already open chats, search and filter by kind while it loads; rapid repeated refreshes can hit the platform MCP limit (about 300 calls/minute). A refresh keeps the previous list on screen while loading.

## Implementation notes

This is a Host + Client bundle with no build step and no third-party runtime dependencies. The Host entry is `index.js` (pure helpers live in `lib.js`); the browser half is `client.js`.

- **Host dependencies**: `inject: ['tools', 'systemPrompt', 'credentials']`; any missing service leaves the plugin PENDING. `ctx.effect` registers `ctx.systemPrompt.section()` and the `ctx.on('tools/pre-execute')` send guard, and disposes them in reverse order.
- **Host Remote**: `listRobots`, `listGroupsQuick(robotId)`, `listGroups(robotId)`, `readMessages(conversationId, limit, robotId)`, `sendMessage(conversationId, content, robotId)`. `listGroupsQuick` returns the group and direct-message directory first; `listGroups` then carries each latest message for preview, ordering and “To reply”. One list read performs one MCP `initialize` and fills latest messages with bounded concurrency.
- **Client**: `client.js` registers the `main` and `sidebar.panellist` slots, calls the Host through Remote descriptors, keeps an inline two-step send confirmation, and starts a new AI session through `uiWorkspace.startSession()`.
- **Configuration**: comes from the row's `config` in `cordis.patch.yml`. `serverName` (default `ymbot`, must match the MCP client row) and `guardSends` (default `true`) are type-checked, and an invalid value fails the load outright.
- **Boundary**: it only claims `mcp__<serverName>__` write operations; every other call goes back through `next()`.
- **Tests**: `node --test test/*.test.mjs` (run from the package directory).

## For developers

API reference, fields, error codes, OAuth and callback verification live in the public docs repository: [CN-Jayden/yuanmei-bot-docs](https://github.com/CN-Jayden/yuanmei-bot-docs).

The plugin mounts the MCP channel (`cordis.patch.yml`), guards sends (`tools/pre-execute` in `index.js`), and provides a left-sidebar workbench that reaches data only through its Remote API. It stores no tokens and does not alter YuanmeiBot data structures.

## License

MIT, see [LICENSE](LICENSE).
