#!/usr/bin/env node
import 'dotenv/config';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { TrelloClient } from './trello-client.js';
import {
  validateAddCardRequest,
  validateAddListRequest,
  validateAddMemberToCardRequest,
  validateArchiveCardRequest,
  validateArchiveListRequest,
  validateAttachImageRequest,
  validateCreateCheckItemOnChecklistRequest,
  validateCreateChecklistRequest,
  validateCreateLabelRequest,
  validateGetCardsListRequest,
  validateGetLabelRequest,
  validateGetListsRequest,
  validateGetRecentActivityRequest,
  validateMoveCardRequest,
  validateRemoveMemberFromCardRequest,
  validateUpdateCardRequest,
  validateUpdateCheckItemRequest,
  validateUpdateLabelRequest,
} from './validators.js';

const SERVER_VERSION = '0.2.1';

type ToolArguments = Record<string, unknown>;
type ToolInputSchema = {
  type: 'object';
  properties: Record<string, unknown>;
  required: string[];
};
type ToolHandler = (args: ToolArguments) => Promise<unknown>;

interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: ToolInputSchema;
  handler: ToolHandler;
}

function objectSchema(
  properties: Record<string, unknown>,
  required: string[] = []
): ToolInputSchema {
  return {
    type: 'object',
    properties,
    required,
  };
}

function jsonResponse(payload: unknown): {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
} {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
  };
}

function errorResponse(error: unknown): {
  content: Array<{ type: 'text'; text: string }>;
  isError: boolean;
} {
  return {
    content: [
      {
        type: 'text',
        text: error instanceof Error ? error.message : 'Unknown error occurred',
      },
    ],
    isError: true,
  };
}

class TrelloServer {
  private readonly server: Server;
  private readonly trelloClient: TrelloClient;
  private readonly toolMap: Map<string, ToolDefinition>;

  constructor() {
    const apiKey = process.env.TRELLO_API_KEY;
    const token = process.env.TRELLO_TOKEN;
    const boardId = process.env.TRELLO_BOARD_ID;

    if (!apiKey || !token || !boardId) {
      throw new Error(
        'TRELLO_API_KEY, TRELLO_TOKEN, and TRELLO_BOARD_ID environment variables are required'
      );
    }

    this.trelloClient = new TrelloClient({ apiKey, token, boardId });
    this.server = new Server(
      {
        name: 'mcp-server-trello',
        version: SERVER_VERSION,
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );
    this.toolMap = new Map(this.createToolDefinitions().map(tool => [tool.name, tool]));

    this.setupToolHandlers();

    this.server.onerror = error => console.error('[MCP Error]', error);
    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  private createValidatedTool<T>(
    name: string,
    description: string,
    inputSchema: ToolInputSchema,
    validate: (args: ToolArguments) => T,
    execute: (validatedArgs: T) => Promise<unknown>
  ): ToolDefinition {
    return {
      name,
      description,
      inputSchema,
      handler: async args => execute(validate(args)),
    };
  }

  private createToolDefinitions(): ToolDefinition[] {
    return [
      this.createValidatedTool(
        'get_cards_by_list_id',
        'Fetch cards from a specific Trello list',
        objectSchema(
          {
            listId: {
              type: 'string',
              description: 'ID of the Trello list',
            },
          },
          ['listId']
        ),
        validateGetCardsListRequest,
        ({ listId }) => this.trelloClient.getCardsByList(listId)
      ),
      this.createValidatedTool(
        'get_lists',
        'Retrieve all lists from the specified board',
        objectSchema({
          boardId: {
            type: 'string',
            description: 'ID of the board to fetch lists from (optional)',
          },
        }),
        validateGetListsRequest,
        ({ boardId }) => this.trelloClient.getLists(boardId)
      ),
      {
        name: 'get_boards',
        description: 'Fetch boards that the authenticated member belongs to',
        inputSchema: objectSchema({}),
        handler: async () => this.trelloClient.getBoards(),
      },
      this.createValidatedTool(
        'get_recent_activity',
        'Fetch recent activity on the Trello board',
        objectSchema({
          limit: {
            type: 'number',
            description: 'Number of activities to fetch (default: 10)',
          },
          boardId: {
            type: 'string',
            description: 'ID of the board to fetch activity from (optional)',
          },
        }),
        validateGetRecentActivityRequest,
        ({ limit, boardId }) => this.trelloClient.getRecentActivity(limit, boardId)
      ),
      this.createValidatedTool(
        'add_card_to_list',
        'Add a new card to a specified list',
        objectSchema(
          {
            listId: {
              type: 'string',
              description: 'ID of the list to add the card to',
            },
            name: {
              type: 'string',
              description: 'Name of the card',
            },
            description: {
              type: 'string',
              description: 'Description of the card',
            },
            dueDate: {
              type: 'string',
              description: 'Due date for the card (ISO 8601 format)',
            },
            labels: {
              type: 'array',
              items: {
                type: 'string',
              },
              description: 'Array of label IDs to apply to the card',
            },
          },
          ['listId', 'name']
        ),
        validateAddCardRequest,
        validArgs => this.trelloClient.addCard(validArgs)
      ),
      this.createValidatedTool(
        'update_card_details',
        "Update an existing card's details",
        objectSchema(
          {
            cardId: {
              type: 'string',
              description: 'ID of the card to update',
            },
            name: {
              type: 'string',
              description: 'New name for the card',
            },
            description: {
              type: 'string',
              description: 'New description for the card',
            },
            dueDate: {
              type: 'string',
              description: 'New due date for the card (ISO 8601 format)',
            },
            labels: {
              type: 'array',
              items: {
                type: 'string',
              },
              description: 'New array of label IDs for the card',
            },
          },
          ['cardId']
        ),
        validateUpdateCardRequest,
        validArgs => this.trelloClient.updateCard(validArgs)
      ),
      this.createValidatedTool(
        'archive_card',
        'Send a card to the archive',
        objectSchema(
          {
            cardId: {
              type: 'string',
              description: 'ID of the card to archive',
            },
          },
          ['cardId']
        ),
        validateArchiveCardRequest,
        ({ cardId }) => this.trelloClient.archiveCard(cardId)
      ),
      this.createValidatedTool(
        'move_card',
        'Move a card to a different list',
        objectSchema(
          {
            cardId: {
              type: 'string',
              description: 'ID of the card to move',
            },
            listId: {
              type: 'string',
              description: 'ID of the target list',
            },
          },
          ['cardId', 'listId']
        ),
        validateMoveCardRequest,
        ({ cardId, listId }) => this.trelloClient.moveCard(cardId, listId)
      ),
      this.createValidatedTool(
        'add_list_to_board',
        'Add a new list to the board',
        objectSchema(
          {
            name: {
              type: 'string',
              description: 'Name of the new list',
            },
            boardId: {
              type: 'string',
              description: 'ID of the board to add the list to (optional)',
            },
          },
          ['name']
        ),
        validateAddListRequest,
        ({ name, boardId }) => this.trelloClient.addList(name, boardId)
      ),
      this.createValidatedTool(
        'archive_list',
        'Send a list to the archive',
        objectSchema(
          {
            listId: {
              type: 'string',
              description: 'ID of the list to archive',
            },
          },
          ['listId']
        ),
        validateArchiveListRequest,
        ({ listId }) => this.trelloClient.archiveList(listId)
      ),
      {
        name: 'get_my_cards',
        description: 'Fetch all cards assigned to the current user',
        inputSchema: objectSchema({}),
        handler: async () => this.trelloClient.getMyCards(),
      },
      this.createValidatedTool(
        'attach_image_to_card',
        'Attach an image to a card directly from a URL',
        objectSchema(
          {
            cardId: {
              type: 'string',
              description: 'ID of the card to attach the image to',
            },
            imageUrl: {
              type: 'string',
              description: 'URL of the image to attach',
            },
            name: {
              type: 'string',
              description: 'Optional name for the attachment',
            },
          },
          ['cardId', 'imageUrl']
        ),
        validateAttachImageRequest,
        ({ cardId, imageUrl, name }) => this.trelloClient.attachImageToCard(cardId, imageUrl, name)
      ),
      this.createValidatedTool(
        'create_checklist_on_card',
        'Create a new checklist on a specific card',
        objectSchema(
          {
            cardId: {
              type: 'string',
              description: 'ID of the card to create the checklist on',
            },
            name: {
              type: 'string',
              description: 'Name of the checklist',
            },
            idChecklistSource: {
              type: 'string',
              description: 'ID of a checklist to copy items from (optional)',
            },
            pos: {
              type: ['string', 'number'],
              description: 'Position of the checklist (top, bottom, or a positive number)',
            },
          },
          ['cardId']
        ),
        validateCreateChecklistRequest,
        ({ cardId, name, idChecklistSource, pos }) =>
          this.trelloClient.createChecklistOnCard(cardId, name, idChecklistSource, pos)
      ),
      this.createValidatedTool(
        'update_checkitem_on_card',
        'Update an item in a checklist on a card',
        objectSchema(
          {
            cardId: { type: 'string', description: 'ID of the card to update the check item on' },
            idCheckItem: { type: 'string', description: 'ID of the check item to update' },
            name: { type: 'string', description: 'New name for the check item' },
            state: {
              type: 'string',
              description: 'New state for the check item (incomplete or complete)',
            },
            idChecklist: {
              type: 'string',
              description: 'ID of the checklist the item belongs to',
            },
            pos: {
              type: ['string', 'number'],
              description: 'Position of the checklist item',
            },
            due: {
              type: 'string',
              description: 'Due date for the checklist item (ISO 8601 format)',
            },
            dueReminder: {
              type: 'number',
              description: 'Due reminder in minutes before the due date',
            },
            idMember: {
              type: 'string',
              description: 'ID of the member to assign to the checklist item',
            },
          },
          ['cardId', 'idCheckItem']
        ),
        validateUpdateCheckItemRequest,
        validArgs => this.trelloClient.updateCheckItemOnCard(validArgs)
      ),
      this.createValidatedTool(
        'create_checkitem_on_checklist',
        'Create a new check item on a specific checklist',
        objectSchema(
          {
            checklistId: {
              type: 'string',
              description: 'ID of the checklist to add the check item to',
            },
            name: {
              type: 'string',
              description: 'Name of the check item',
            },
            pos: {
              type: ['string', 'number'],
              description: 'Position of the check item',
            },
            checked: {
              type: 'boolean',
              description: 'Initial checked state of the item',
            },
            due: {
              type: 'string',
              description: 'Due date for the check item (ISO 8601 format)',
            },
            dueReminder: {
              type: 'number',
              description: 'Minutes before due for the reminder',
            },
            idMember: {
              type: 'string',
              description: 'ID of the member to assign to the check item',
            },
          },
          ['checklistId', 'name']
        ),
        validateCreateCheckItemOnChecklistRequest,
        validArgs => this.trelloClient.createCheckItemOnChecklist(validArgs)
      ),
      this.createValidatedTool(
        'get_label',
        'Get a label by ID',
        objectSchema(
          {
            id: {
              type: 'string',
              description: 'ID of the label to retrieve',
            },
          },
          ['id']
        ),
        validateGetLabelRequest,
        ({ id }) => this.trelloClient.getLabel(id)
      ),
      this.createValidatedTool(
        'create_label',
        'Create a new label on a board',
        objectSchema(
          {
            name: { type: 'string', description: 'Name of the label' },
            color: { type: 'string', description: 'Color of the label' },
            idBoard: { type: 'string', description: 'ID of the board to add the label to' },
          },
          ['name', 'color', 'idBoard']
        ),
        validateCreateLabelRequest,
        validArgs => this.trelloClient.createLabel(validArgs)
      ),
      this.createValidatedTool(
        'update_label',
        "Update an existing label's details",
        objectSchema(
          {
            id: { type: 'string', description: 'ID of the label to update' },
            name: { type: 'string', description: 'New name of the label' },
            color: { type: 'string', description: 'New color of the label' },
          },
          ['id']
        ),
        validateUpdateLabelRequest,
        validArgs => this.trelloClient.updateLabel(validArgs)
      ),
      this.createValidatedTool(
        'add_member_to_card',
        'Add a member to a card',
        objectSchema(
          {
            cardId: { type: 'string', description: 'ID of the card to add the member to' },
            memberId: { type: 'string', description: 'ID of the member to add' },
          },
          ['cardId', 'memberId']
        ),
        validateAddMemberToCardRequest,
        ({ cardId, memberId }) => this.trelloClient.addMemberToCard(cardId, memberId)
      ),
      this.createValidatedTool(
        'remove_member_from_card',
        'Remove a member from a card',
        objectSchema(
          {
            cardId: { type: 'string', description: 'ID of the card to remove the member from' },
            memberId: { type: 'string', description: 'ID of the member to remove' },
          },
          ['cardId', 'memberId']
        ),
        validateRemoveMemberFromCardRequest,
        ({ cardId, memberId }) => this.trelloClient.removeMemberFromCard(cardId, memberId)
      ),
    ];
  }

  private setupToolHandlers(): void {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: Array.from(this.toolMap.values()).map(({ name, description, inputSchema }) => ({
        name,
        description,
        inputSchema,
      })),
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async request => {
      try {
        const tool = this.toolMap.get(request.params.name);

        if (!tool) {
          throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${request.params.name}`);
        }

        const args = (request.params.arguments ?? {}) as ToolArguments;
        return jsonResponse(await tool.handler(args));
      } catch (error) {
        return errorResponse(error);
      }
    });
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Trello MCP server running on stdio');
  }
}

const server = new TrelloServer();
server.run().catch(console.error);
