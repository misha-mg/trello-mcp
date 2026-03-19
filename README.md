# MCP Server Trello

A Model Context Protocol (MCP) server for Trello boards. It exposes Trello operations as MCP tools, validates inputs before hitting the API, and applies request throttling to stay within Trello limits.

## What It Supports

- Board discovery with `get_boards`
- Board and list inspection
- Card creation, update, archive, and movement
- Attachments by image URL
- Checklists and checklist items
- Labels
- Card member assignment

## Requirements

- Node.js 16+
- A Trello API key
- A Trello token
- A Trello board ID

Create Trello credentials here:

- API key: <https://trello.com/app-key>
- Token: generate from the Trello authorization flow
- Board ID: either inspect the board JSON or use `get_boards` and copy the `id`

## Configuration

Copy the provided example file and fill in your values:

```bash
cp example.env .env
```

Required variables:

```env
TRELLO_API_KEY=your-api-key
TRELLO_TOKEN=your-token
TRELLO_BOARD_ID=your-board-id
```

`TRELLO_BOARD_ID` is the default board used by tools such as `get_lists`, `get_recent_activity`, and `add_list_to_board`. Some tools also accept a board override explicitly.

## Installation

### From npm

```bash
npm install @misha_mg/mcp-server-trello
```

### From source

```bash
git clone https://github.com/delorenj/mcp-server-trello.git
cd mcp-server-trello
npm install
npm run build
```

### With Docker

```bash
docker compose up --build
```

`compose.yml` expects the Trello environment variables to be available in your shell or `.env`.

## Running the Server

### Standard stdio transport

```bash
npm run build
npm start
```

### Cursor helper

```bash
npm run build
npm run start:cursor
```

`start:cursor` now proxies stdin/stdout correctly, so it can act as a transport wrapper for MCP clients that launch a command instead of the compiled server directly.

### MCP Inspector

```bash
npm run build
npm run inspector
```

## Tool Catalog

### Board and list tools

| Tool | Description |
| --- | --- |
| `get_boards` | List boards available to the authenticated user. |
| `get_lists` | List lists for the configured board or an overridden `boardId`. |
| `add_list_to_board` | Create a new list on the configured board or an overridden `boardId`. |
| `archive_list` | Archive a list by `listId`. |
| `get_recent_activity` | Fetch recent board activity, optionally limited by `limit` and `boardId`. |

### Card tools

| Tool | Description |
| --- | --- |
| `get_cards_by_list_id` | List cards in a Trello list. |
| `add_card_to_list` | Create a card in a list. |
| `update_card_details` | Update card name, description, due date, or labels. |
| `move_card` | Move a card to another list. |
| `archive_card` | Archive a card. |
| `get_my_cards` | List cards assigned to the authenticated user. |
| `attach_image_to_card` | Add an attachment to a card from an image URL. |

### Checklist tools

| Tool | Description |
| --- | --- |
| `create_checklist_on_card` | Create a checklist on a card. |
| `update_checkitem_on_card` | Update a card checklist item. |
| `create_checkitem_on_checklist` | Add a new checklist item. |

### Label tools

| Tool | Description |
| --- | --- |
| `get_label` | Fetch a label by ID. |
| `create_label` | Create a label on a board. |
| `update_label` | Update a label's name or color. |

### Membership tools

| Tool | Description |
| --- | --- |
| `add_member_to_card` | Assign a member to a card. |
| `remove_member_from_card` | Remove a member from a card. |

## Example Tool Calls

Create a card:

```json
{
  "name": "add_card_to_list",
  "arguments": {
    "listId": "65f0abc1234567890def1234",
    "name": "Prepare launch checklist",
    "description": "Create the Trello launch checklist for the release",
    "dueDate": "2026-03-31T12:00:00.000Z"
  }
}
```

List cards assigned to the current user:

```json
{
  "name": "get_my_cards"
}
```

Create a label:

```json
{
  "name": "create_label",
  "arguments": {
    "name": "Blocked",
    "color": "red",
    "idBoard": "65f0abc1234567890def9876"
  }
}
```

## Development

Available scripts:

- `npm run build` compiles TypeScript into `build/`
- `npm run dev` runs the TypeScript entrypoint directly
- `npm run lint` runs ESLint
- `npm run format` formats `src/**/*.ts`
- `npm run inspector` launches the MCP Inspector
- `npm run test:server` launches the Inspector against the built server

## Implementation Notes

- Input validation happens before API calls.
- Zero-argument tools accept omitted `arguments`; clients do not need to send an empty object.
- HTTP `429` responses are retried with a bounded retry strategy.
- Rate limiting is enforced before each request using Trello's documented quotas.

## Limitations

- This repository currently has no automated test suite.
- Tools return raw Trello API payloads as formatted JSON text.
- Some Trello endpoints return partial or shape-varying responses, so downstream clients should not assume every field is always present.

## License

MIT. See [LICENSE](LICENSE).
