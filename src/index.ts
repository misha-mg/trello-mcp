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
  validateGetCardsListRequest,
  validateGetRecentActivityRequest,
  validateAddCardRequest,
  validateUpdateCardRequest,
  validateArchiveCardRequest,
  validateAddListRequest,
  validateArchiveListRequest,
  validateMoveCardRequest,
  validateAttachImageRequest,
} from './validators.js';

// Basic validator for CreateChecklistOnCard, consider moving to validators.ts
function validateCreateChecklistRequest(args: Record<string, unknown>): {
  cardId: string;
  name?: string;
  idChecklistSource?: string;
  pos?: string | number;
} {
  if (typeof args.cardId !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'cardId must be a string');
  }
  if (args.name !== undefined && typeof args.name !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'name must be a string if provided');
  }
  if (args.idChecklistSource !== undefined && typeof args.idChecklistSource !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'idChecklistSource must be a string if provided');
  }
  if (args.pos !== undefined && typeof args.pos !== 'string' && typeof args.pos !== 'number') {
    throw new McpError(ErrorCode.InvalidParams, 'pos must be a string or number if provided');
  }
  return args as {
    cardId: string;
    name?: string;
    idChecklistSource?: string;
    pos?: string | number;
  };
}

// Basic validator for UpdateCheckItemOnCard, consider moving to validators.ts
function validateUpdateCheckItemRequest(args: Record<string, unknown>): {
  cardId: string;
  idCheckItem: string;
  name?: string;
  state?: string;
  idChecklist?: string;
  pos?: string | number;
  due?: string;
  dueReminder?: number;
  idMember?: string;
} {
  if (typeof args.cardId !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'cardId must be a string');
  }
  if (typeof args.idCheckItem !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'idCheckItem must be a string');
  }
  if (args.name !== undefined && typeof args.name !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'name must be a string if provided');
  }
  if (args.state !== undefined && typeof args.state !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'state must be a string if provided');
  }
  if (args.idChecklist !== undefined && typeof args.idChecklist !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'idChecklist must be a string if provided');
  }
  if (args.pos !== undefined && typeof args.pos !== 'string' && typeof args.pos !== 'number') {
    throw new McpError(ErrorCode.InvalidParams, 'pos must be a string or number if provided');
  }
  if (args.due !== undefined && typeof args.due !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'due must be a string if provided');
  }
  if (args.dueReminder !== undefined && typeof args.dueReminder !== 'number') {
    throw new McpError(ErrorCode.InvalidParams, 'dueReminder must be a number if provided');
  }
  if (args.idMember !== undefined && typeof args.idMember !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'idMember must be a string if provided');
  }
  return args as {
    cardId: string;
    idCheckItem: string;
    name?: string;
    state?: string;
    idChecklist?: string;
    pos?: string | number;
    due?: string;
    dueReminder?: number;
    idMember?: string;
  };
}

// Basic validator for CreateCheckItemOnChecklist, consider moving to validators.ts
function validateCreateCheckItemOnChecklistRequest(args: Record<string, unknown>): {
  checklistId: string;
  name: string;
  pos?: string | number;
  checked?: boolean;
  due?: string;
  dueReminder?: number;
  idMember?: string;
} {
  if (typeof args.checklistId !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'checklistId must be a string');
  }
  if (typeof args.name !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'name must be a string');
  }
  if (args.pos !== undefined && typeof args.pos !== 'string' && typeof args.pos !== 'number') {
    throw new McpError(ErrorCode.InvalidParams, 'pos must be a string or number if provided');
  }
  if (args.checked !== undefined && typeof args.checked !== 'boolean') {
    throw new McpError(ErrorCode.InvalidParams, 'checked must be a boolean if provided');
  }
  if (args.due !== undefined && typeof args.due !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'due must be a string if provided');
  }
  if (args.dueReminder !== undefined && typeof args.dueReminder !== 'number') {
    throw new McpError(ErrorCode.InvalidParams, 'dueReminder must be a number if provided');
  }
  if (args.idMember !== undefined && typeof args.idMember !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'idMember must be a string if provided');
  }
  return args as {
    checklistId: string;
    name: string;
    pos?: string | number;
    checked?: boolean;
    due?: string;
    dueReminder?: number;
    idMember?: string;
  };
}

// Basic validators for Label actions, consider moving to validators.ts
function validateGetLabelRequest(args: Record<string, unknown>): { id: string } {
  if (typeof args.id !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'id must be a string');
  }
  return { id: args.id };
}

function validateCreateLabelRequest(args: Record<string, unknown>): {
  name: string;
  color: string;
  idBoard: string;
} {
  if (typeof args.name !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'name must be a string');
  }
  if (typeof args.color !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'color must be a string');
  }
  if (typeof args.idBoard !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'idBoard must be a string');
  }
  return {
    name: args.name,
    color: args.color,
    idBoard: args.idBoard,
  };
}

function validateUpdateLabelRequest(args: Record<string, unknown>): {
  id: string;
  name?: string;
  color?: string;
} {
  if (typeof args.id !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'id must be a string');
  }
  if (args.name !== undefined && typeof args.name !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'name must be a string if provided');
  }
  if (args.color !== undefined && typeof args.color !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'color must be a string if provided');
  }
  return args as { id: string; name?: string; color?: string };
}

// Basic validators for Add/Remove Member actions, consider moving to validators.ts
function validateAddMemberToCardRequest(args: Record<string, unknown>): {
  cardId: string;
  memberId: string;
} {
  if (typeof args.cardId !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'cardId must be a string');
  }
  if (typeof args.memberId !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'memberId must be a string');
  }
  return { cardId: args.cardId, memberId: args.memberId };
}

function validateRemoveMemberFromCardRequest(args: Record<string, unknown>): {
  cardId: string;
  memberId: string;
} {
  if (typeof args.cardId !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'cardId must be a string');
  }
  if (typeof args.memberId !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'memberId must be a string');
  }
  return { cardId: args.cardId, memberId: args.memberId };
}

class TrelloServer {
  private server: Server;
  private trelloClient: TrelloClient;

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
        name: 'trello-server',
        version: '0.1.1',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupToolHandlers();

    // Error handling
    this.server.onerror = error => console.error('[MCP Error]', error);
    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async (_args, _extra) => ({
      tools: [
        {
          name: 'get_cards_by_list_id',
          description: 'Fetch cards from a specific Trello list',
          inputSchema: {
            type: 'object',
            properties: {
              listId: {
                type: 'string',
                description: 'ID of the Trello list',
              },
            },
            required: ['listId'],
          },
        },
        {
          name: 'get_lists',
          description: 'Retrieve all lists from the specified board',
          inputSchema: {
            type: 'object',
            properties: {},
            required: [],
          },
        },
        {
          name: 'get_recent_activity',
          description: 'Fetch recent activity on the Trello board',
          inputSchema: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of activities to fetch (default: 10)',
              },
            },
            required: [],
          },
        },
        {
          name: 'add_card_to_list',
          description: 'Add a new card to a specified list',
          inputSchema: {
            type: 'object',
            properties: {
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
            required: ['listId', 'name'],
          },
        },
        {
          name: 'update_card_details',
          description: "Update an existing card's details",
          inputSchema: {
            type: 'object',
            properties: {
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
            required: ['cardId'],
          },
        },
        {
          name: 'archive_card',
          description: 'Send a card to the archive',
          inputSchema: {
            type: 'object',
            properties: {
              cardId: {
                type: 'string',
                description: 'ID of the card to archive',
              },
            },
            required: ['cardId'],
          },
        },
        {
          name: 'move_card',
          description: 'Move a card to a different list',
          inputSchema: {
            type: 'object',
            properties: {
              cardId: {
                type: 'string',
                description: 'ID of the card to move',
              },
              listId: {
                type: 'string',
                description: 'ID of the target list',
              },
            },
            required: ['cardId', 'listId'],
          },
        },
        {
          name: 'add_list_to_board',
          description: 'Add a new list to the board',
          inputSchema: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description: 'Name of the new list',
              },
            },
            required: ['name'],
          },
        },
        {
          name: 'archive_list',
          description: 'Send a list to the archive',
          inputSchema: {
            type: 'object',
            properties: {
              listId: {
                type: 'string',
                description: 'ID of the list to archive',
              },
            },
            required: ['listId'],
          },
        },
        {
          name: 'get_my_cards',
          description: 'Fetch all cards assigned to the current user',
          inputSchema: {
            type: 'object',
            properties: {},
            required: [],
          },
        },
        {
          name: 'attach_image_to_card',
          description: 'Attach an image to a card directly from a URL',
          inputSchema: {
            type: 'object',
            properties: {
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
                description: 'Optional name for the attachment (defaults to "Image Attachment")',
              },
            },
            required: ['cardId', 'imageUrl'],
          },
        },
        {
          name: 'create_checklist_on_card',
          description: 'Create a new checklist on a specific card',
          inputSchema: {
            type: 'object',
            properties: {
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
                description:
                  'Position of the checklist (top, bottom, or a positive number) (optional)',
              },
            },
            required: ['cardId'],
          },
        },
        {
          name: 'update_checkitem_on_card',
          description: 'Update an item in a checklist on a card',
          inputSchema: {
            type: 'object',
            properties: {
              cardId: { type: 'string', description: 'ID of the card to update the checkItem on' },
              idCheckItem: { type: 'string', description: 'ID of the checkItem to update' },
              name: { type: 'string', description: 'New name for the checkItem (optional)' },
              state: {
                type: 'string',
                description: 'New state for the checkItem (incomplete or complete) (optional)',
              },
              idChecklist: {
                type: 'string',
                description: 'ID of the checklist the item belongs to (optional)',
              },
              pos: {
                type: ['string', 'number'],
                description: 'Position of the checklist item (optional)',
              },
              due: {
                type: 'string',
                description: 'Due date for the checklist item (ISO 8601 format) (optional)',
              },
              dueReminder: {
                type: 'number',
                description: 'Due reminder for the checklist item as minutes before due (optional)',
              },
              idMember: {
                type: 'string',
                description: 'ID of the member to assign to the checklist item (optional)',
              },
            },
            required: ['cardId', 'idCheckItem'],
          },
        },
        {
          name: 'create_checkitem_on_checklist',
          description: 'Create a new check item on a specific checklist',
          inputSchema: {
            type: 'object',
            properties: {
              checklistId: {
                type: 'string',
                description: 'ID of the checklist to add the check item to',
              },
              name: { type: 'string', description: 'Name of the check item' },
              pos: {
                type: ['string', 'number'],
                description: 'Position of the check item (optional)',
              },
              checked: {
                type: 'boolean',
                description: 'Initial checked state of the item (optional)',
              },
              due: {
                type: 'string',
                description: 'Due date for the check item (ISO 8601 format) (optional)',
              },
              dueReminder: {
                type: 'number',
                description: 'Minutes before due for due reminder (optional)',
              },
              idMember: {
                type: 'string',
                description: 'ID of the member to assign to the check item (optional)',
              },
            },
            required: ['checklistId', 'name'],
          },
        },
        {
          name: 'get_label',
          description: 'Get a label by ID',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'ID of the label to retrieve' },
            },
            required: ['id'],
          },
        },
        {
          name: 'create_label',
          description: 'Create a new label on a board',
          inputSchema: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Name of the label' },
              color: { type: 'string', description: 'Color of the label' },
              idBoard: { type: 'string', description: 'ID of the board to add the label to' },
            },
            required: ['name', 'color', 'idBoard'],
          },
        },
        {
          name: 'update_label',
          description: "Update an existing label's details",
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'ID of the label to update' },
              name: { type: 'string', description: 'New name of the label (optional)' },
              color: { type: 'string', description: 'New color of the label (optional)' },
            },
            required: ['id'],
          },
        },
        {
          name: 'add_member_to_card',
          description: 'Add a member to a card',
          inputSchema: {
            type: 'object',
            properties: {
              cardId: { type: 'string', description: 'ID of the card to add the member to' },
              memberId: { type: 'string', description: 'ID of the member to add' },
            },
            required: ['cardId', 'memberId'],
          },
        },
        {
          name: 'remove_member_from_card',
          description: 'Remove a member from a card',
          inputSchema: {
            type: 'object',
            properties: {
              cardId: { type: 'string', description: 'ID of the card to remove the member from' },
              memberId: { type: 'string', description: 'ID of the member to remove' },
            },
            required: ['cardId', 'memberId'],
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request, _extra) => {
      try {
        if (!request.params.arguments) {
          throw new McpError(ErrorCode.InvalidParams, 'Missing arguments');
        }

        const args = request.params.arguments as Record<string, unknown>;

        switch (request.params.name) {
          case 'get_cards_by_list_id': {
            const validArgs = validateGetCardsListRequest(args);
            const cards = await this.trelloClient.getCardsByList(validArgs.listId);
            return {
              content: [{ type: 'text', text: JSON.stringify(cards, null, 2) }],
            };
          }

          case 'get_lists': {
            const lists = await this.trelloClient.getLists();
            return {
              content: [{ type: 'text', text: JSON.stringify(lists, null, 2) }],
            };
          }

          case 'get_recent_activity': {
            const validArgs = validateGetRecentActivityRequest(args);
            const activity = await this.trelloClient.getRecentActivity(validArgs.limit);
            return {
              content: [{ type: 'text', text: JSON.stringify(activity, null, 2) }],
            };
          }

          case 'add_card_to_list': {
            const validArgs = validateAddCardRequest(args);
            const card = await this.trelloClient.addCard(validArgs);
            return {
              content: [{ type: 'text', text: JSON.stringify(card, null, 2) }],
            };
          }

          case 'update_card_details': {
            const validArgs = validateUpdateCardRequest(args);
            const card = await this.trelloClient.updateCard(validArgs);
            return {
              content: [{ type: 'text', text: JSON.stringify(card, null, 2) }],
            };
          }

          case 'archive_card': {
            const validArgs = validateArchiveCardRequest(args);
            const card = await this.trelloClient.archiveCard(validArgs.cardId);
            return {
              content: [{ type: 'text', text: JSON.stringify(card, null, 2) }],
            };
          }

          case 'move_card': {
            const validArgs = validateMoveCardRequest(args);
            const card = await this.trelloClient.moveCard(validArgs.cardId, validArgs.listId);
            return {
              content: [{ type: 'text', text: JSON.stringify(card, null, 2) }],
            };
          }

          case 'add_list_to_board': {
            const validArgs = validateAddListRequest(args);
            const list = await this.trelloClient.addList(validArgs.name);
            return {
              content: [{ type: 'text', text: JSON.stringify(list, null, 2) }],
            };
          }

          case 'archive_list': {
            const validArgs = validateArchiveListRequest(args);
            const list = await this.trelloClient.archiveList(validArgs.listId);
            return {
              content: [{ type: 'text', text: JSON.stringify(list, null, 2) }],
            };
          }

          case 'get_my_cards': {
            const cards = await this.trelloClient.getMyCards();
            return {
              content: [{ type: 'text', text: JSON.stringify(cards, null, 2) }],
            };
          }

          case 'attach_image_to_card': {
            const validArgs = validateAttachImageRequest(args);
            const attachment = await this.trelloClient.attachImageToCard(
              validArgs.cardId,
              validArgs.imageUrl,
              validArgs.name
            );
            return {
              content: [{ type: 'text', text: JSON.stringify(attachment, null, 2) }],
            };
          }

          case 'create_checklist_on_card': {
            const validArgs = validateCreateChecklistRequest(args);
            const checklist = await this.trelloClient.createChecklistOnCard(
              validArgs.cardId,
              validArgs.name,
              validArgs.idChecklistSource,
              validArgs.pos
            );
            return {
              content: [{ type: 'text', text: JSON.stringify(checklist, null, 2) }],
            };
          }

          case 'update_checkitem_on_card': {
            const validArgs = validateUpdateCheckItemRequest(args);
            const updatedItem = await this.trelloClient.updateCheckItemOnCard({
              cardId: validArgs.cardId,
              idCheckItem: validArgs.idCheckItem,
              name: validArgs.name,
              state: validArgs.state,
              idChecklist: validArgs.idChecklist,
              pos: validArgs.pos,
              due: validArgs.due,
              dueReminder: validArgs.dueReminder,
              idMember: validArgs.idMember,
            });
            return {
              content: [{ type: 'text', text: JSON.stringify(updatedItem, null, 2) }],
            };
          }

          case 'create_checkitem_on_checklist': {
            const validArgs = validateCreateCheckItemOnChecklistRequest(args);
            const newItem = await this.trelloClient.createCheckItemOnChecklist({
              checklistId: validArgs.checklistId,
              name: validArgs.name,
              pos: validArgs.pos,
              checked: validArgs.checked,
              due: validArgs.due,
              dueReminder: validArgs.dueReminder,
              idMember: validArgs.idMember,
            });
            return {
              content: [{ type: 'text', text: JSON.stringify(newItem, null, 2) }],
            };
          }

          case 'get_label': {
            const validArgs = validateGetLabelRequest(args);
            const label = await this.trelloClient.getLabel(validArgs.id);
            return {
              content: [{ type: 'text', text: JSON.stringify(label, null, 2) }],
            };
          }

          case 'create_label': {
            const validArgs = validateCreateLabelRequest(args);
            const label = await this.trelloClient.createLabel({
              name: validArgs.name,
              color: validArgs.color,
              idBoard: validArgs.idBoard,
            });
            return {
              content: [{ type: 'text', text: JSON.stringify(label, null, 2) }],
            };
          }

          case 'update_label': {
            const validArgs = validateUpdateLabelRequest(args);
            const label = await this.trelloClient.updateLabel({
              id: validArgs.id,
              name: validArgs.name,
              color: validArgs.color,
            });
            return {
              content: [{ type: 'text', text: JSON.stringify(label, null, 2) }],
            };
          }

          case 'add_member_to_card': {
            const validArgs = validateAddMemberToCardRequest(args);
            const card = await this.trelloClient.addMemberToCard(
              validArgs.cardId,
              validArgs.memberId
            );
            return {
              content: [{ type: 'text', text: JSON.stringify(card, null, 2) }],
            };
          }

          case 'remove_member_from_card': {
            const validArgs = validateRemoveMemberFromCardRequest(args);
            const result = await this.trelloClient.removeMemberFromCard(
              validArgs.cardId,
              validArgs.memberId
            );
            return {
              content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
            };
          }

          default:
            throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${request.params.name}`);
        }
      } catch (error: any) {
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
    });
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Trello MCP server running on stdio');
  }
}

const server = new TrelloServer();
server.run().catch(console.error);
