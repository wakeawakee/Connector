# Connector Personal

**v1.9.0** · [![Desktop install](https://github.com/wakeawakee/Connector/actions/workflows/install.yml/badge.svg?branch=main)](https://github.com/wakeawakee/Connector/actions/workflows/install.yml)

**One local workspace for Codex and Claude Code.** Start with a question about your repository, ask another account to continue the work, and keep the conversation in one place.

[Install](#install-in-one-command) · [Restart](#after-a-shutdown) · [LLMAPI](#llmapi) · [Connect accounts](#connect-your-accounts) · [Try a project](#your-first-project) · [Switch profiles](#switch-without-starting-over) · [Privacy](#where-your-data-goes) · [Troubleshooting](#troubleshooting)

## Already installed? Run `connector`

After a shutdown or restart, open Terminal or PowerShell under the same computer user account and run

```sh
connector
```

**Click the localhost link printed in your terminal.** Personal uses [127.0.0.1:4327](http://127.0.0.1:4327/). A registered Mac owner with the owner shortcut uses [127.0.0.1:4317](http://127.0.0.1:4317/). Open **Usage** to see your saved Codex and Claude accounts and **Workspace** to resume saved chats. Valid sign-ins are reused. If a provider expires a session, sign in again on that account’s card.

Keep the Personal terminal open. If Connector is already running, use the connected tab. To apply an update, finish any running work, stop Personal with Ctrl+C and run `connector` again while online. [Older installations and missing shortcuts](#automatic-updates) have separate startup instructions.

### Protect your local chats on first launch

1. Open the localhost link printed by your own Connector terminal. Check the port before entering anything.
2. Open the one-time setup file in your home folder. On macOS use Finder **Shift + Command + G** and enter `~/.connector-personal/chat-setup.txt`. On Linux open `~/.connector-personal/chat-setup.txt`. On Windows use File Explorer and enter `%USERPROFILE%\.connector-personal\chat-setup.txt`. The separate Mac owner installation uses `~/.connector-local/chat-setup.txt`.
3. Paste the code into **Protect local chats**. Create a unique passphrase of at least 16 characters and save it in your password manager. Never enter a provider password. Choose **Encrypt and open**. Keep Connector running until the workspace appears.
4. Reopen with your passphrase. The setup file disappears after setup. Use **Lock** to close the interactive session. Finish active work first.

**There is no passphrase reset.** Back up the entire encrypted chat folder together with `chat-vault.json` after migration. Never delete the vault file or downgrade to an older version that expects plaintext. If migration is interrupted, restart and use the same passphrase. After each server restart, scheduled tasks wait for the first unlock. Locking the browser leaves the server running for scheduled tasks. Stop the server to end that access.

## One checkout bug, two agents

[![Connector walkthrough with captions. Check usage, type a question into Codex, then switch to Claude for tests in the same chat.](docs/overview.gif)](https://cdn.jsdelivr.net/gh/wakeawakee/Connector@a3530a7739a66a7cfa7a27e6e2ff19f9ee830a00/docs/overview.mp4)

**[Watch with narration · 34 seconds](https://cdn.jsdelivr.net/gh/wakeawakee/Connector@a3530a7739a66a7cfa7a27e6e2ff19f9ee830a00/docs/overview.mp4)** · [Open an issue](https://github.com/wakeawakee/Connector/issues/new) · [MIT license](LICENSE)

Try the same workflow in a project you trust.

1. Open **Usage** and choose a profile with room to work.
2. Ask Codex, “Why can an empty cart check out? Show the one-line fix.”
3. Switch to Claude in the same chat and ask, “Give me two test cases for that fix.”
4. Explore **LLMAPI** separately or open the chat’s **•••** menu to manage its local history.

The walkthrough captures Connector’s interface with sample profiles and simulated quotas. It replays real answers from a sample project with shortened waits and synthetic narration. The switch is manual.

**Where your accounts live.** Personal runs at [127.0.0.1:4327](http://127.0.0.1:4327) on the computer where you install it. Reopening it under the same OS user keeps Personal profiles and chats. Separate computers, OS users and owner installations have separate data. Sign in on each new installation. The hosted pairing page requires a compatible owner server and a fresh pairing key. Personal keeps remote access disabled.

## Why use Connector?

You can start with one subscription and add more later. Check usage before sending a prompt, switch between providers for a second opinion, or let Auto choose an available profile. Each chat stays attached to one project directory. Your files remain in that directory as agents change.

## Install in one command

The installer registers a per-user `connector` launcher. When needed it appends the launcher directory to your user PATH through the Windows user environment or your Bash, Zsh, Fish or sh startup file. No system-wide PATH changes. Open a fresh terminal after installation.

Choose your operating system. Paste **one line** into a regular terminal and press Enter. No repository clone, manual extraction, global npm install, or administrator prompt is required.

### macOS and Linux

Open **Terminal** and run the following command.

```sh
curl -fsSL --retry 3 https://raw.githubusercontent.com/wakeawakee/Connector/main/install.sh | sh
```

For x64 or ARM64 Macs and modern glibc Linux systems with curl, tar, and sha256sum or shasum. Minimal distributions may need these tools first.

### Windows

Open **Windows PowerShell** or **PowerShell** on 64-bit Windows 10 or 11. Use a normal user window.

```powershell
Invoke-RestMethod https://raw.githubusercontent.com/wakeawakee/Connector/main/install.ps1 | Invoke-Expression
```

These commands execute code from this repository. Review the [shell installer](install.sh) or [PowerShell installer](install.ps1) before running it. The first run downloads Connector, a private checksum-verified Node.js runtime with npm, the official provider CLIs, and locked dependencies including a prebuilt terminal module. Allow several minutes and enough disk space for the downloads.

### Open the dashboard

**Returning Mac owners** — If your Mac has a registered owner installation, the shell command reopens [your existing workspace on port 4317](http://127.0.0.1:4317). It uses your original profiles and chats in place. If the server was stopped, it starts locally with web sharing off. If another tab is connected, use that tab. Closing the last dashboard stops interactive work. Scheduled runs continue.

**New installations** — Wait for this message.

```text
Connector is ready. Open your local dashboard.
http://127.0.0.1:4327
Keep this terminal open. Press Ctrl+C to stop.
```

Click **[http://127.0.0.1:4327](http://127.0.0.1:4327)** on the same computer. Some terminals require Ctrl+click or ⌘+click. You can also paste the URL into a browser. Use one dashboard tab.

### After a shutdown

Open a new terminal on the same device under the same OS user and run

```sh
connector
```

Click the printed localhost URL. Keep the Personal terminal open while working. Your chats and provider login state live outside the app directory. Sign in again if a provider expires or revokes your login. Deleting the data folder or changing OS users can remove access. A shutdown interrupts active work.

Already installed before 1.8? Start once using the **local launch** instructions below with `--register-command` appended. If your old updater replaces itself, repeat that local launch once to register the shortcut. You do not need to redownload the installer for supported auto-updating versions.

### LLMAPI

Open **LLMAPI** in the sidebar for a separate session. For device compute, [install Ollama](https://ollama.com/download), download a model that fits your hardware, start Ollama locally and click **Find models**. The local route uses port 11434. Use a trusted local runtime.

**Try free cloud inference without a key.** Choose **Cloud · Pollinations Auto (free)**, enter a non-sensitive test prompt and approve sending it. Treat requests as public. Pollinations and its upstream provider receive the prompt and included context. The reply shows the model ID when the provider reports it. Availability, model routing and limits can change.

Other cloud options include [OpenRouter free routes](https://openrouter.ai/docs/guides/routing/routers/free-models-router), [Ollama Cloud](https://docs.ollama.com/cloud), NVIDIA and DeepSeek. Enter a provider key and choose a model ID. Providers set availability, limits and pricing. Review requests before sending. The selected service receives the key, prompt, up to three previous turns and matching passages via your local server. Use **Clear session** to erase all temporary LLMAPI chats, keys and training data from the page. Reloading also clears them. These models have no project or terminal access.

**Work in parallel.** Switch between **[LLMAPI](http://127.0.0.1:4327/#llmapi)** and **← Workspace** in the same tab. The two streams and stop buttons are independent. Model switching in LLMAPI keeps the current thread. Use **New chat** and the chat picker for additional temporary conversations. The main workspace keeps its own saved projects, accounts and chat history.

**Models → Custom data & training** lets you enter response requirements such as `Answer in three short bullets`. These take effect immediately across LLMAPI chats in this tab and are included in requests. Training is optional. Connector builds a local text search index from TXT, Markdown or CSV. Optionally train a local intent classifier with at least two labels, one example per line, such as `Billing | refund an order` and `Support | crash at startup`. Click **Train locally**. Verify predictions and references. This does not fine-tune LLM weights.

The main workspace shows Claude text as it streams, Codex messages as the CLI completes each item, and timestamped tool activity. Private reasoning and raw command output are excluded.

### Automatic updates

| Installation | How to get the latest passing version |
| --- | --- |
| New Personal install | Run the one-command installer for your OS once. Use `connector` for subsequent launches. |
| Personal with the shortcut | Run `connector` after stopping the previous session. Updates are checked on startup. |
| Personal 1.6.3+ without the shortcut | Use the local launch command below. Add `--register-command` to register the shortcut if needed. |
| Registered owner or source checkout | Maintained separately. Personal updates do not replace your owner workspace. |

Updates preserve the application’s separate data directory. Use the same device and operating system account. Temporary LLMAPI conversations, unsent drafts and in-progress tasks do not survive a restart.

**Upgrading from 1.6.2 or earlier?** Finish your work, stop Personal with Ctrl+C and run the installation command above once more. This adds the updater. The installation command always fetches the current main branch.

Starting with 1.6.3, the local launch commands below check GitHub for the latest successful Desktop install run on main. A higher version downloads automatically from that commit before the server starts. Only use automatic updates if you trust this repository to run code on your computer. GitHub receives ordinary download requests, including your IP address. The updater sends no chat content, project files or account credentials.

- Connector checks dependencies and both agent executables before switching versions. Your previous app is kept as a backup. Profiles and chats stay in the separate `.connector-personal` directory.
- If the check fails or you are offline, the installed version starts. An open session stays on its current version until you stop and relaunch it.
- To skip the startup check, append `--no-update` to the local launch command or set `CONNECTOR_AUTO_UPDATE=0`. Registered Mac owner workspaces and source checkouts are maintained separately.

<details>
<summary>Local launch and login diagnostics</summary>

**macOS / Linux**

```sh
"$HOME/.connector-node-v24.24.0/bin/node" "$HOME/.connector-personal-app/personal.mjs"
```

**Windows PowerShell**

```powershell
& "$HOME\.connector-node-v24.24.0\node.exe" "$HOME\.connector-personal-app\personal.mjs"
```

For a login check, substitute `profiles.mjs` for `personal.mjs` in the launch command and append `status`. For interactive sign-in, append `login "Codex 1"` or `login "Claude 1"` instead. Create the profile in Usage first.

</details>

## Connect your accounts

1. Open **Usage → Add account** and choose **Codex** or **Claude Code**.
2. A new profile starts sign-in immediately. To retry a signed-out profile, choose **Sign in** on its card. Complete the official provider flow in your browser. You need a subscription or account eligible for that provider's CLI. Connector does not ask for an API key.
3. Return to **Usage → Refresh**. Finish one sign-in before starting another.
4. To add another account, repeat the process. Check the account chooser carefully if the browser remembers your previous login.

You can create **10 Codex and 10 Claude profiles**. Duplicate logins to the same subscription share its limits. Use accounts you are authorized to operate and follow each provider's terms.

### Read the usage dashboard

Usage shows the email reported by each signed-in subscription under its profile name. Check it before switching profiles. Connector keeps that label in memory and out of agent requests. Hide Usage before sharing your screen.

Blue identifies Codex and orange identifies Claude. The workspace meter shows the lowest remaining percentage across unexpired windows. Open **Usage** for individual windows, last readings, and reset times in your time zone.

| Meter | Meaning |
| --- | --- |
| Green | More than 35% remains |
| Amber | More than 15% and up to 35% remains |
| Red | 15% or less remains |
| Usage pending | No reading is available. Sign-in can still be valid. |

Limits refresh periodically while the dashboard is open. Connector calls Claude Code’s built-in `/usage` and accepts recognized zero-turn reports. If a reading is unavailable, Connector falls back to a terminal snapshot where supported. Use **Check usage** in a signed-in Claude terminal to confirm pending or stale readings.

## Your first project

1. Choose **Workspace → New chat**. Paste the full path to a trusted project into **Project**. Examples include `~/Projects/storefront` and `C:\Projects\storefront`. A missing directory can be created. Check the spelling before sending.
2. Choose an account or **Auto** in the menu beside **Send**. For your first request, try the following.

   > Inspect this repository and explain how to run its tests. Leave the files unchanged.

3. Press **Enter** to send or **Shift+Enter** for a line break. Continue in the same chat.

   > Add one regression test for the behavior we just discussed. Show what changed and which checks you ran.

4. Inspect the changes in your editor. If Git is available, run `git status` and `git diff`. Commit only the changes you want.

## Attach a document or screenshot

Click **Attach files**, drop files on the composer, or paste a screenshot. Click a file chip to preview the extracted text or image before sending and click **×** to remove anything you did not intend to send. Add a question before choosing **Send**.

> Compare the attached product brief with this repository. List missing requirements and cite the relevant PDF pages and source files.

| Format | Limits and behavior |
| --- | --- |
| Text PDF | Choose a range of up to 100 pages from a PDF up to 10 MB. The browser extracts text and labels pages that have no readable text. |
| PDF scans, diagrams and charts | Choose **Page images** and select the relevant pages. Each selected page uses one image slot and shares the 480 KB message budget. Check legibility in preview. This mode sends images, without local OCR. |
| UTF-8 text, code, JSON, CSV, Markdown | Up to 45,000 extracted characters across five files. The whole prompt including encoded file text must fit 50,000 characters. |
| PNG or JPEG | Up to 480 KB total. The image is available for this request only. Attach it again if the next agent needs the original. |

Text attachments become part of saved chat history and can reach later agents. Images are sent to the selected provider. Codex receives a temporary image file that Connector removes when the CLI call finishes. Review sensitive data before sending. Do not attach secrets or credentials.

Hover over Accounts or focus it with the keyboard to check remaining usage and reset times. Click Accounts for the full dashboard. Drag the sidebar edge to resize it, or focus the divider and use the arrow keys. Double-click or press Enter to reset. Your browser remembers the width. Use the sidebar button to hide or show navigation. Open **•••** beside a recent chat to rename the chat, change its project label in this browser, schedule a turn or delete the local conversation and its schedule. Deletion requires confirmation and keeps repository files intact.

Replies support tables, quotes, links, lists and code blocks. Choose **Markdown** to inspect the original reply. Connector shortens repeated long answers and skips earlier copies of identical files reattached on the current turn when preparing context. The saved transcript stays intact. Team and Review modes use additional agent calls.

### Queue follow-ups

While a task runs, type another message and press **⌘ + Enter** on Mac or **Ctrl + Enter** on Windows and Linux. Enter and **＋** also queue a prompt. Text prompts run in order in the same project after the preceding task succeeds. Use **Send now** on a queued prompt to move it first. If a task is running, confirm before interrupting it. Partial edits may remain. Use **Remove** to skip a waiting prompt. **■** stops the current task and pauses the queue. Queued text can continue in a background browser tab. If a task fails or finishes while another Connector view is open, review the queued prompts and choose **Resume queue**. Keep the tab open. Pending prompts are in memory only. Browser actions and file attachments need a separate turn.

## Talk to an agent

For more natural spoken replies, open **Voices** in the composer. Choose Heart, Emma or Michael to save and preview that voice. The first preview downloads a verified [Kokoro English model](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) of about 92 MB. Playback runs on your CPU and can take a few seconds to start. The choice is saved in this browser. Select System voice to return to device speech. If neural playback fails, Connector tries your system voice.

Use the localhost dashboard in a current desktop browser on macOS, Windows or Linux. Start with **Dictate**. Confirm the first-use download and wait for **Listening**. Allow microphone access for this site and the browser in system privacy settings. Speak English, pause for about a second, and check the draft before pressing **Send**. Keep turns under 22 seconds. Longer recordings stop with a draft for review.

- Modern browsers with AudioWorklet and microphone access use [Sherpa ONNX](https://github.com/k2-fsa/sherpa-onnx) and a [46 MB English model](https://huggingface.co/csukuangfj/sherpa-onnx-nemo-ctc-en-conformer-small). The first use downloads and verifies the model from Hugging Face. Audio stays in memory on the local computer. Only submitted text goes to the selected agent. Transcription can make mistakes.
- If the browser lacks local capture support, it may offer browser dictation with a separate warning about online processing. Device dictation is another option.
- If there is no local playback voice and neural playback is unavailable, hands-free input still works with text replies. Install a system speech voice and restart the browser to try spoken replies. On Linux, check Speech Dispatcher and a compatible speech engine. If the microphone is blocked, check the site permission for the exact localhost address and OS privacy settings.

Choose **Read aloud** under a reply, or enable **Speak replies** for automatic playback of new answers. Connector uses a local speech voice and skips fenced code. Choose **Stop audio** or press Escape to interrupt. Voice controls use the current chat, repository and agent selection. For hands-free turns, choose **Voice mode** with an empty draft and no pending attachments. Confirm the prompt and speak. Local hands-free mode stays ready through silence. Pause for about 2.6 seconds to finish a turn. After a two-second review window, Connector sends the transcript to the selected agent, speaks the final answer, and listens again. **Interrupt** stops playback for your next turn. **End voice**, Escape, or hiding the tab ends listening. This does not cancel a task already sent. Use **Stop** to cancel that task. Speech recognition and local playback require browser and OS support.

## Projects and sessions

Choose **Projects → Open local repository…** and pick an existing folder. On Linux, the dialog uses Zenity or KDialog. You can also paste the path. Choose **New session** beside the folder, select a profile, and send a message to save the session. Reopen that chat to continue in the same folder. Switching profiles keeps the folder and bounded chat history. Agents can edit files in place.

For Codex browser tasks, open **Plugins & tools → Open Codex for browser tools**. Check `/mcp` for a connected browser server or use `/plugins` to configure a trusted integration. The button opens a native terminal. It does not install browser software or grant site access. For lower usage, keep Self-review off and use a single builder. Browser observations and prior chat context can consume tokens.


**Rename** a project in Projects to change its label in this browser. The folder stays in place. Rename chat saves the new title locally.

**Schedule** a saved chat in Projects. Choose a local time or **In 5 hours**, review the continuation message, then select a profile, provider, or Auto. The agent can edit the project and use subscription quota. Keep the computer awake and Connector running. You can close the tab. Close interactive terminals before the scheduled time. Connector waits up to 24 hours for an idle server and a fresh positive quota reading. Snapshot-only accounts cannot run unattended. A new message cancels the schedule. Use **Edit schedule** to change or cancel it. Reopen the chat to see results. This creates one new turn with saved context. It cannot restore a stopped process or unsaved terminal state.

**Use browser** shows the browser running Connector and the system’s default HTTPS browser when detectable. Enter an address or use ↗ beside a chat link to open it through the operating system after confirmation. Ordinary links still open in a new tab. Opening a site does not authorize automation. Claude controls a connected extension, which may be in another browser. Check your selection in the extension. In a Codex chat, choose **Use browser** and select an available Claude account for this turn. That Claude account receives the draft and recent context, performs the browser task through its connected extension and replies in the same chat. Codex stays selected for the next turn. This is an explicit handoff to Claude.

**Browser tasks** — Install and sign into the [official Claude extension](https://chromewebstore.google.com/detail/claude/fcoeoabgfenejglbffodgkkbkcdhcgfn) in a supported Chromium browser. In **Plugins & tools**, choose **Start Claude in Chrome** for a signed-in Claude profile. Review browser permissions and run `/chrome` in that terminal to check the connection. Follow [Anthropic’s setup guide](https://code.claude.com/docs/en/chrome) if prompted to reconnect. Use only trusted websites. In shared chat, select a Claude profile, type a request, then choose **Use browser** and confirm **Send browser request**. Review the request before sending. This enables Claude in Chrome for one turn, uses recent context and keeps your original agent selected afterward. Sign in directly on the site and select upload files yourself. Never paste login credentials into chat. Previously authorized website actions can run without additional prompts. Review any action details before allowing them. Keep browser work separate from file edits. Scheduled, ordinary voice and unattended turns cannot activate this control. For example, ask for a list of public business websites and a draft outreach message. Review recipients and wording before requesting any send.

While voice mode is listening, change accounts from the agent menu between turns to keep the same chat. Switching discards the current audio capture. A pending transcript stays in the draft for review.


1. Open **Projects** and enter the full path of a trusted repository. Existing conversations are grouped by their folder automatically.
2. Choose **New session** beside a folder for a fresh chat in that project. Send the first message to save it. Sessions share files but have separate conversation histories.
3. Click a saved session to reopen it with its previous agent selection. Unsaved project shortcuts live in the current browser.

## Plugins and native terminals

Choose **Plugins & tools**, select your signed-in profile, verify the project folder and open the terminal. Wait for the normal CLI prompt. The tools menu opens Codex `/plugins` or Claude `/plugin`, and `/mcp` for connected servers. Claude also offers `/chrome`. The CLI handles setup, login, permission checks and tool availability. A terminal already in use keeps its original folder.

If your open chat and terminal use the same folder, **Insert recent chat into draft** adds up to four short excerpts (2,400 characters total) for you to review before sending. Files are not reattached. Local navigation and draft preparation make no model calls. Sending a draft, enabling tools, or running a review can consume subscription capacity. Plugins and browser permissions are not automatically passed into shared chat.

## Find and reuse earlier work

Use **Search chats** to find a title or project directory. Choose **Edit as new prompt** to revise an earlier message in the composer without overwriting chat history. Reattach any files needed for the new turn.

## Follow an agent’s work

Web links, Markdown links and local preview URLs in replies open in a separate tab. Check the destination before opening it. Commands inside fenced code stay plain text.

Click the activity line under the agent name to show timestamped actions. Drag its lower edge or focus the handle and use the arrow keys to resize. The panel shows up to 80 recent events per reply. It omits raw commands, file paths, tool output and private reasoning. Use **Open terminal** for native CLI interactions.

For Claude’s browser integration, open a signed-in Claude terminal and choose **Claude in Chrome** to run `/chrome`. Review permissions in the native CLI. This requires the [Claude browser extension and a supported subscription](https://code.claude.com/docs/en/chrome). Browser access stays separate from the main chat.

## Switch without starting over

On **Usage**, click **Use in chat** on an available profile to return to your conversation with that account selected. **Open terminal** starts a separate CLI session.

For hands-free recovery choose **Auto** before sending. If you pinned Codex 1 and it runs out, switch manually. In the same chat, open the agent menu, choose **Codex 2**, and send the next message. This also works from Claude 1 to Claude 2, or across providers. If a task stopped halfway, ask the next agent to inspect existing changes before continuing.

| Choice | What happens |
| --- | --- |
| Named profile | Pins the next request to that account. Unavailable profiles cannot receive new requests. |
| Auto | Ranks eligible profiles using the lowest remaining percentage in recent readings. Unknown or stale readings rank below fresh ones. |
| Codex only / Claude only | Restricts automatic selection to that provider. |
| Team | A builder works first. A second account reviews with read-only tools. |
| Self-review · +1 | Adds one read-only request to the builder's account to check the answer and identify mistakes or unsupported claims. Team already includes review. |

In **Auto**, a recognized subscription limit can switch accounts even after edits have started. Connector waits for the CLI to exit and starts the next eligible profile in the same folder and chat, with the request, recent conversation, attachments and a bounded progress checkpoint. Provider-only modes stay with that provider. A pinned profile stays pinned. Reviewers stay read-only.

The next agent is asked to inspect files and avoid repeating completed work. Native agent memory and running processes cannot transfer. Check external actions such as deployments before retrying. Cancellation, unrelated errors or no eligible backup stop the task. Every extra review uses subscription capacity. Review improves the opportunity to catch errors, but cannot guarantee correctness.

### What carries over?

Connector keeps the full saved chat locally and sends a bounded excerpt to each new CLI turn. Long chats are shortened automatically using the first request, selected earlier user requests and recent messages. Older details can drop out. Keep important decisions in a project file and ask the agent to read it. Provider-internal reasoning, terminal scrollback and hidden session state do not transfer.

## Where your data goes

**Local history and cloud processing are separate.** After setup Connector Personal encrypts saved workspace chats in `~/.connector-personal/chats` with AES-256-GCM and a passphrase-derived key (scrypt). Each save uses a fresh nonce. Migration checks each encrypted file before replacing the original. Until setup completes, old plaintext may remain. LLMAPI conversations are temporary.

Encryption protects saved message contents, titles and schedules. It does not hide file sizes, timestamps, browser preferences, project paths stored elsewhere, provider sign-ins or old backups. Anyone with control of your OS account can still delete files, change the app or inspect an unlocked session. Use a private OS account, disk encryption and a screen lock.

To remove a saved conversation, choose **••• → Delete chat** beside it. This removes Connector’s local history file. It cannot securely erase backups, CLI logs, project files or data retained by a provider. Check [OpenAI’s Codex policy](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan) and [Anthropic’s Claude Code policy](https://code.claude.com/docs/en/data-usage) for your plan and settings.

If prompts must stay on the device, use a trusted local model in **LLMAPI** with networking disabled after setup. Avoid cloud providers and external tools for that work.

- **Local:** The dashboard listens on loopback. App files live in `~/.connector-personal-app`, the private runtime in `~/.connector-node-v24.24.0`, and profiles and chats in `~/.connector-personal`. On Windows, `~` means your user folder.
- **Provider:** Prompts, selected history and relevant repository content can reach the selected provider. Auto and Team may use both providers. Keep sensitive material out of projects and prompts unless sharing it is authorized.
- **Access:** Use a trusted device. Anyone able to operate the dashboard can run local tools. Do not expose the port through a public tunnel. Never share profile directories, login URLs or authorization codes. Each person should install a separate copy.

## Troubleshooting

| Problem | Try this |
| --- | --- |
| Download or checksum error | Check your connection, available storage and access to GitHub, nodejs.org and the npm registry. Retry the installer. Do not bypass verification. |
| Dashboard disconnected | Close duplicate tabs, check the server terminal and reopen the local link. |
| Port already in use | Check whether Connector is already running in another terminal. |
| Wrong account appears | Confirm the account on the provider page before approving the login. |
| No available account | Check sign-in, quota windows, your pinned selection and provider filters. Team needs two eligible accounts. |
| A task stopped unexpectedly | Inspect your working tree for partial changes before retrying. Closing the dashboard tab stops running tasks. |

[Desktop installation checks](https://github.com/wakeawakee/Connector/actions/workflows/install.yml) test startup and CLI version commands without signing into personal accounts.

## Optional usage counts

Reporting starts off. Under **Usage → Share optional usage counts**, you can opt in or turn it off at any time. The install command itself sends no analytics. The dashboard reports once per local data directory on opt-in and once per UTC day when opened while enabled. Reports include the event type and OS family. Deleting local preferences can cause repeat counts.

The [hosted page](https://myconnector.pages.dev) has a separate browser checkbox for page loads and successful pairings. Cloudflare processes network metadata. The counter database stores daily totals by event and platform only. Reports exclude prompts, keys, account details, repository paths and device identifiers. Disabling reporting stops future events and leaves previous aggregate counts intact.

## Issues and contributions

[Browse open issues](https://github.com/wakeawakee/Connector/issues) or [report a bug or suggest a feature](https://github.com/wakeawakee/Connector/issues/new). Include your operating system, Connector version, steps to reproduce, expected behavior and actual result. Remove private paths, chat content, login links, pairing keys and tokens from screenshots or logs. Please keep security-sensitive details out of public issues.

## License

Connector is available under the [MIT License](LICENSE). Provider subscriptions, CLIs and dependencies retain their own terms.
