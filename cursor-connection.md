# Connecting MCP Server Trello to Cursor

This guide will help you connect the MCP (Model Context Protocol) Trello server to Cursor IDE.

## Prerequisites

1. Make sure you have all the required environment variables set in your `.env` file:
   ```
   TRELLO_API_KEY=your-api-key
   TRELLO_TOKEN=your-token
   TRELLO_BOARD_ID=your-board-id
   ```

2. Ensure you have built the project:
   ```bash
   npm run build
   ```

## Starting the Server for Cursor

We've provided a special script to start the MCP server in a way that makes it compatible with Cursor:

```bash
npm run start:cursor
```

This script will start the server and keep it running, ready to accept connections from Cursor.

## Configuring Cursor

To connect Cursor to this MCP server:

1. Open Cursor IDE
2. Go to Settings (⚙️) > Integrations > MCP (or similar, depending on your Cursor version)
3. Add a new MCP server with the following details:
   - Name: Trello MCP
   - Command: `/bin/bash -c "cd /Users/mishahorodnytskyi/Documents/IT/mcp-server-trello && npm run start:cursor"`
   - Working Directory: `/Users/mishahorodnytskyi/Documents/IT/mcp-server-trello`

4. Save the configuration and restart Cursor if necessary

## Troubleshooting

If you encounter the "client closed" error:

1. Make sure the server is running correctly with `npm run start:cursor`
2. Check that your `.env` file contains all required variables
3. Verify that Cursor is configured to use the correct command to start the server
4. Try restarting Cursor
5. Check the logs in the terminal where you started the server for any error messages

## Testing the Connection

To verify that the connection is working:

1. Open a chat with the AI assistant in Cursor
2. Ask it to use one of the Trello tools, such as "Show me all the lists on my Trello board"
3. If everything is configured correctly, the AI should be able to access your Trello board through the MCP server

## Alternative Methods

If the above doesn't work, you can also try:

1. Using the MCP Inspector to debug the server:
   ```bash
   npm run inspector
   ```

2. Installing the server via Smithery:
   ```bash
   npx -y @smithery/cli install @modelcontextprotocol/mcp-server-trello
   ``` 