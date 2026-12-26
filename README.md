# Connector Personal

**One local workspace for Codex and Claude Code.** Bring an existing Git repository, connect your own subscriptions, and keep the conversation going when you switch providers.

[Quick start](#quick-start) · [Connect accounts](#connect-accounts) · [First project](#first-project) · [Everyday commands](#everyday-commands) · [Troubleshooting](#troubleshooting)

| Workspace | What you can do |
| --- | --- |
| Chat | Build, debug, and review files in a folder on your computer. |
| Profiles | Keep up to 10 Codex and 10 Claude Code profiles separate. |
| Usage | Compare remaining capacity and reset times where the provider reports them. |
| Appearance | Switch between black and white themes. Blue identifies Codex and orange identifies Claude. |

## Quick start

**Before installing** you need [Node.js 24 or newer with npm](https://nodejs.org/en/download) and at least one official CLI. See [Codex CLI](https://developers.openai.com/codex/cli/) or [Claude Code](https://code.claude.com/docs/en/setup). Use an account with subscription access to the CLI. Connector uses the provider’s sign-in flow and does not ask for an API key.

Tested on Apple Silicon macOS. Linux requires Python, make, and a C++ compiler for the terminal dependency. Linux and WSL2 are unverified. Native Windows is unsupported.

### Install and launch in one command

With Git installed, run this in Terminal from a folder where you want to keep the source code. It creates a new `Connector` directory.

```sh
git clone --depth 1 https://github.com/wakeawakee/Connector.git && node Connector/install.mjs --start
```

When **Connector is ready** appears, click the local URL. On macOS, try **⌘ + click**. If your terminal does not support links, copy the URL into your browser.

> **Prefer a ZIP?** Choose **Code → Download ZIP** on GitHub. Extract it, open a terminal inside the extracted folder, and run `node install.mjs --start`.

Open **[http://127.0.0.1:4327](http://127.0.0.1:4327)** in one browser tab. Keep the terminal and tab open while working. The installer uses the locked npm dependencies and refuses to overwrite an existing installation.

## Connect accounts

1. Open **Usage → Add account** and choose **Codex** or **Claude Code**.
2. Click **Sign in** on the new card. Complete authorization on the provider’s page using your own account.
3. Return to **Usage** and click **Refresh**. Finish one sign-in before starting another.
4. For a second subscription, add another profile and choose the other account in the browser. Signing in twice to one subscription does not increase its limits.

**Reading the meters** • Green means more than 35% remains, amber means 16–35%, and red means 15% or less. The workspace bar shows the lowest remaining percentage across unexpired windows. Open Usage for individual windows and reset times in your local time zone.

Codex limits refresh periodically. Claude may show a snapshot after an interactive terminal response on supported plans. Pending usage means the reading is unavailable, even when login succeeded.

## First project

Open a terminal in your trusted repository and run `pwd`. Copy the full path into **Workspace → Project**. Check the path carefully because a missing directory may be created. Choose **Auto** and try this first prompt.

> Read the README and inspect the project structure. Explain how to run the app and tests. Leave the files unchanged.

Press **Enter** to send or **Shift + Enter** for a new line. Continue in this chat to keep its project and recent context. Use **New chat** before changing folders. Check changes with `git status` and `git diff` before committing.

| Mode | Behavior |
| --- | --- |
| Auto | Prefers the highest remaining capacity among recent readings. Unknown readings rank below fresh ones. |
| Auto · Codex only / Claude only | Restricts selection to the chosen provider. |
| Team | A builder works first, then another profile reviews the result with read-only tools. Both calls use subscription capacity. |

Connector can retry another eligible account when a recognized usage limit occurs before work starts. If work may have begun, inspect the repository before retrying. Terminal sessions have separate history.

## Everyday commands

Restart the installed dashboard from any directory.

```sh
node "$HOME/.connector-personal-app/personal.mjs"
```

Check existing logins or start an interactive login for a profile you already added.

```sh
node "$HOME/.connector-personal-app/profiles.mjs" status
node "$HOME/.connector-personal-app/profiles.mjs" login "Codex 1"
```

Stop the server with **Ctrl + C** after tasks finish. Closing the dashboard tab stops active tasks and terminals.

## Privacy and access

- The dashboard listens on loopback. Use it on a trusted computer. Anyone with access to the dashboard can operate local tools. Do not expose it through a tunnel or port forwarding.
- Model requests go to the selected provider. Auto and Team can send relevant files and chat context to either provider. Context includes up to 4,000 characters of the first request and up to 20,000 characters of subsequent conversation. Long chats can lose older details.
- The app lives in `~/.connector-personal-app`. Profiles and chats live in `~/.connector-personal`. Keep that directory, sign-in links, and authorization codes private.
- Each person installs their own copy and signs in independently. This edition has no hosted accounts or guest access.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Command not found | Run `node -v`, `npm -v`, and either `codex --version` or `claude --version`. Restart Terminal after installing missing tools. |
| Already installed | Use the restart command above. Your existing installation is preserved. |
| Dashboard disconnected | Check that the server is running and close duplicate tabs. Reopen the local link. |
| Wrong account offered | Use the provider’s account chooser before approving. Verify the intended profile in Usage. |
| Claude usage pending | Open the signed-in Claude terminal, try **Check usage**, and refresh Usage. A percentage may still be unavailable. |
| No available account | Check sign-in status, selected provider, and reset times. Team requires two eligible profiles. |
