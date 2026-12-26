# Frontend Implementation Plan — Telegram Community Gate & Admin Panel

## Goal Description

Connect the website frontend to the finalized backend APIs so that:
1. **Users (Mandatory Login):** Whenever a logged-in user opens a gated feature, the frontend calls `GET /api/v1/communities/status` to check which of the 3 Telegram channels (`academy`, `ea_strategies`, `intelligence`) they have joined. If not yet linked or joined, a **"Join Telegram Community"** pop-up guides them through connecting Telegram, joining channels, and verifying.
2. **Staff Admin Panel (Optional):** Manage `@LunarWolfAssistantBot` settings, per-channel `channel_instructions`, FAQ override rules, and open escalations (`telegram_assistant_pending_replies`).

> [!IMPORTANT]
> Only the **live** backend endpoints are used in this plan:
> - User gate: `GET /api/v1/communities/status?refresh=false|true` (login required)
> - Public landing cards: `GET /api/v1/communities` (no login)
> - Staff Admin APIs: `/api/v1/telegram/assistant/*` (staff role required)
>
> *(The removed `/communities/message` and `/communities/feedback` endpoints are **not** used.)*

---

## User-Facing Flow (Community Gate Pop-up)

```mermaid
flowchart TD
    A["Logged-in user clicks a feature"] --> B["Call GET /api/v1/communities/status"]
    B --> C{"is_telegram_linked?"}
    C -->|"false"| D["Show Pop-up — Step 1: Connect Telegram<br/>Button: 'Connect Telegram' -> open connect_deep_link<br/>Button: 'I've Connected — Verify' -> ?refresh=true"]
    D -->|"User clicks Verify / returns to tab"| B2["Call GET /api/v1/communities/status?refresh=true"]
    B2 --> C
    C -->|"true"| E{"Has required channel(s)<br/>joined === true?"}
    E -->|"Yes"| F["Close pop-up & continue to feature"]
    E -->|"No"| G["Show Pop-up — Step 2: Join Channels<br/>List all 3 channels with ✅ Joined / ❌ Not Joined<br/>Button: 'Join' -> open invite_url<br/>Button: 'Verify Membership' -> ?refresh=true"]
    G -->|"User clicks Verify / returns to tab"| B2
```

### Exact Backend API Contract

#### `GET /api/v1/communities/status?refresh=false`
- **Auth:** `Authorization: Bearer <access_token>` (required)
- **Query param:**
  - `refresh=false` *(default)* — fast check (uses 3-minute Redis cache)
  - `refresh=true` — bypasses cache and re-checks Telegram live *(use on the "Verify" button)*

**Response when Telegram is NOT linked yet:**
```json
{
  "status": "success",
  "data": {
    "is_telegram_linked": false,
    "telegram_chat_id": null,
    "connect_deep_link": "https://t.me/LunarWolfAssistantBot?start=link_tok_abc123",
    "channels": [
      { "slug": "academy", "channel_name": "Lunar Wolf Academy", "invite_url": "https://t.me/wUyTmSftnvg5MmQ0", "joined": false, "member_status": "telegram_not_linked" },
      { "slug": "ea_strategies", "channel_name": "Lunar EA Strategies", "invite_url": "https://t.me/hXaXLJfAc0OTY0", "joined": false, "member_status": "telegram_not_linked" },
      { "slug": "intelligence", "channel_name": "Lunar Intelligence", "invite_url": "https://t.me/etSYhOjzgBg0YjE0", "joined": false, "member_status": "telegram_not_linked" }
    ],
    "joined_channels": []
  },
  "message": "Communities status fetched successfully"
}
```

**Response when Telegram IS linked:**
```json
{
  "status": "success",
  "data": {
    "is_telegram_linked": true,
    "telegram_chat_id": 777888,
    "connect_deep_link": null,
    "channels": [
      { "slug": "academy", "channel_name": "Lunar Wolf Academy", "invite_url": "https://t.me/wUyTmSftnvg5MmQ0", "joined": true, "member_status": "member" },
      { "slug": "ea_strategies", "channel_name": "Lunar EA Strategies", "invite_url": "https://t.me/hXaXLJfAc0OTY0", "joined": false, "member_status": "left" },
      { "slug": "intelligence", "channel_name": "Lunar Intelligence", "invite_url": "https://t.me/etSYhOjzgBg0YjE0", "joined": true, "member_status": "administrator" }
    ],
    "joined_channels": ["academy", "intelligence"]
  },
  "message": "Communities status fetched successfully"
}
```

---

## TypeScript Types & API Helper

```ts
export interface CommunityChannelStatus {
  slug: "academy" | "ea_strategies" | "intelligence" | string;
  channel_name: string;
  invite_url: string | null;
  joined: boolean;
  member_status: string;
}

export interface CommunitiesStatusResponse {
  is_telegram_linked: boolean;
  telegram_chat_id: number | null;
  connect_deep_link: string | null;
  channels: CommunityChannelStatus[];
  joined_channels: string[];
}

export async function fetchCommunitiesStatus(
  accessToken: string,
  refresh = false
): Promise<CommunitiesStatusResponse> {
  const url = `/api/v1/communities/status?refresh=${refresh ? "true" : "false"}`;
  const res = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Failed to fetch community status (${res.status})`);
  const json = await res.json();
  return json.data as CommunitiesStatusResponse;
}
```

---

## Pop-up UI States & UX Recommendations

### 1. Component Behavior (`CommunityJoinModal`)
- **State A — Loading:** Show spinner while `fetchCommunitiesStatus()` runs.
- **State B — Not Linked (`!data.is_telegram_linked`):**
  - Title: *"Connect Your Telegram"*
  - Description: *"Link your Telegram account once so we can verify your community membership."*
  - Primary button: **"Connect Telegram"** → `window.open(data.connect_deep_link, "_blank", "noopener,noreferrer")`
  - Secondary button: **"I've Connected — Verify"** → calls `fetchCommunitiesStatus(token, true)`
- **State C — Linked (`data.is_telegram_linked`):**
  - Render all 3 rows from `data.channels`:
    - Channel name (`ch.channel_name`)
    - Status badge:
      - `ch.joined === true` → green **`Joined`**
      - `ch.joined === false` → amber/red **`Not Joined`**
    - Action button (only when `!ch.joined && ch.invite_url`):
      - **"Join"** → `window.open(ch.invite_url, "_blank", "noopener,noreferrer")`
  - Footer button: **"Verify Membership"** → calls `fetchCommunitiesStatus(token, true)`
  - Show inline helper message if still not joined after clicking **Verify**:
    *"We didn't detect your membership yet. Make sure you tapped Join in Telegram and try again."*

### 2. Gate Helper (Before Entering Any Feature)
Choose your product rule in **one place** on the frontend:
```ts
// Example: require a specific channel OR all 3 OR any 1
export function hasChannelAccess(
  status: CommunitiesStatusResponse,
  requiredSlug?: string // e.g. "academy" | "ea_strategies" | "intelligence"
): boolean {
  if (!status.is_telegram_linked) return false;
  if (requiredSlug) {
    return status.joined_channels.includes(requiredSlug);
  }
  return status.channels.every((c) => c.joined); // change to .some(...) if any 1 is enough
}
```

### 3. Auto Re-Check on Tab Focus (Smooth UX)
When the user clicks **Connect Telegram** or **Join**, they switch to the Telegram app/tab and then return to your website. Adding a `focus` listener automatically refreshes status when the modal is open:
```ts
useEffect(() => {
  if (!isOpen) return;
  const onFocus = () => {
    void refreshStatus(true); // calls ?refresh=true
  };
  window.addEventListener("focus", onFocus);
  return () => window.removeEventListener("focus", onFocus);
}, [isOpen]);
```

### 4. Error / Edge-Case Handling
| Case | What to show |
|---|---|
| `401 Unauthorized` | Redirect to login / refresh JWT token |
| `member_status === "channel_id_not_configured"` | Disable Verify error spam; show *"Channel verification is being configured by admin."* |
| `member_status === "error"` / `"unavailable"` | Show *"Could not verify with Telegram right now. Please retry in a moment."* |
| `connect_deep_link === null` while unlinked | Show retry button calling `?refresh=true` |

---

## Optional: Staff Admin Panel (`/admin/telegram-assistant`)

All endpoints below require a **staff JWT** (`require_non_user_role`).

| Section / Tab | Backend Endpoint(s) | UI Controls |
|---|---|---|
| **Bot Settings** | `GET /api/v1/telegram/assistant/config`<br/>`PUT /api/v1/telegram/assistant/config` | Toggle `enabled`, edit `bot_username`, `team_chat_id`, `global_instructions` textarea, `cooldown_seconds`, `fallback_mode` (`silent` / `ephemeral_nudge`), `nudge_delete_seconds` |
| **3 Channels & Instructions** | `GET /api/v1/telegram/assistant/channels`<br/>`PUT /api/v1/telegram/assistant/channels/{slug}` | Cards for `academy`, `ea_strategies`, `intelligence` with inputs for `channel_chat_id` (`-100...`), `discussion_chat_id`, `invite_url`, `welcome_message`, `channel_instructions` textarea, and `is_active` toggle |
| **FAQ Rules** | `GET /api/v1/telegram/assistant/rules`<br/>`POST /api/v1/telegram/assistant/rules`<br/>`PUT /api/v1/telegram/assistant/rules/{rule_id}`<br/>`DELETE /api/v1/telegram/assistant/rules/{rule_id}` | Table + modal form: `name`, `channel_slug` (optional/all), `match_type` (`keyword` / `regex` / `exact`), `pattern`, `reply_text`, `priority`, `is_active` |
| **Open Escalations** | `GET /api/v1/telegram/assistant/escalations`<br/>`POST /api/v1/telegram/assistant/escalations/{pending_id}/reply` | Live queue table of users who clicked **No** (`ticket_code`, `channel_slug`, `sender_username`, `question_text`, `answer_text`). Reply modal sends `{ reply_text }` → delivers DM and **removes the row** from the table |

---

## Frontend Verification Checklist

1. **Unlinked user:** Click gated feature → pop-up opens on **"Connect Telegram"** using `connect_deep_link`; tapping **Start** in `@LunarWolfAssistantBot` and returning to the site auto-advances to the 3-channel list.
2. **Partial join:** User joins only `academy` → `academy` shows **`Joined`**, while `ea_strategies` and `intelligence` show **`Not Joined`** with working **Join** buttons.
3. **Fresh verify:** Click **Join** on `ea_strategies`, return to website, click **Verify Membership** → calls `?refresh=true` and updates badge to **`Joined`** immediately.
4. **Full access:** Once required channel(s) have `joined: true`, the pop-up closes and the feature opens without re-prompting (cached 3 min in Redis).
5. **Admin escalation (if built):** Open `/admin/telegram-assistant` → Escalations → send reply → verify DM arrives in Telegram and the row disappears immediately from the list.
