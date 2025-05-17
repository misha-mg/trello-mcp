import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';

export function validateString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, `${field} must be a string`);
  }
  return value;
}

export function validateOptionalString(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  return validateString(value, 'value');
}

export function validateNumber(value: unknown, field: string): number {
  if (typeof value !== 'number') {
    throw new McpError(ErrorCode.InvalidParams, `${field} must be a number`);
  }
  return value;
}

export function validateOptionalNumber(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  return validateNumber(value, 'value');
}

export function validateStringArray(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every(item => typeof item === 'string')) {
    throw new McpError(ErrorCode.InvalidParams, 'Value must be an array of strings');
  }
  return value;
}

export function validateOptionalStringArray(value: unknown): string[] | undefined {
  if (value === undefined) return undefined;
  return validateStringArray(value);
}

export function validateGetCardsListRequest(args: Record<string, unknown>): { listId: string } {
  if (!args.listId) {
    throw new McpError(ErrorCode.InvalidParams, 'listId is required');
  }
  return {
    listId: validateString(args.listId, 'listId'),
  };
}

export function validateGetRecentActivityRequest(args: Record<string, unknown>): {
  limit?: number;
  boardId?: string;
} {
  return {
    limit: validateOptionalNumber(args.limit),
    boardId: validateOptionalString((args as any).boardId),
  };
}

export function validateAddCardRequest(args: Record<string, unknown>): {
  listId: string;
  name: string;
  description?: string;
  dueDate?: string;
  labels?: string[];
} {
  if (!args.listId || !args.name) {
    throw new McpError(ErrorCode.InvalidParams, 'listId and name are required');
  }
  return {
    listId: validateString(args.listId, 'listId'),
    name: validateString(args.name, 'name'),
    description: validateOptionalString(args.description),
    dueDate: validateOptionalString(args.dueDate),
    labels: validateOptionalStringArray(args.labels),
  };
}

export function validateUpdateCardRequest(args: Record<string, unknown>): {
  cardId: string;
  name?: string;
  description?: string;
  dueDate?: string;
  labels?: string[];
} {
  if (!args.cardId) {
    throw new McpError(ErrorCode.InvalidParams, 'cardId is required');
  }
  return {
    cardId: validateString(args.cardId, 'cardId'),
    name: validateOptionalString(args.name),
    description: validateOptionalString(args.description),
    dueDate: validateOptionalString(args.dueDate),
    labels: validateOptionalStringArray(args.labels),
  };
}

export function validateArchiveCardRequest(args: Record<string, unknown>): { cardId: string } {
  if (!args.cardId) {
    throw new McpError(ErrorCode.InvalidParams, 'cardId is required');
  }
  return {
    cardId: validateString(args.cardId, 'cardId'),
  };
}

export function validateAddListRequest(args: Record<string, unknown>): {
  name: string;
  boardId?: string;
} {
  if (!args.name) {
    throw new McpError(ErrorCode.InvalidParams, 'name is required');
  }
  return {
    name: validateString(args.name, 'name'),
    boardId: validateOptionalString((args as any).boardId),
  };
}

export function validateArchiveListRequest(args: Record<string, unknown>): { listId: string } {
  if (!args.listId) {
    throw new McpError(ErrorCode.InvalidParams, 'listId is required');
  }
  return {
    listId: validateString(args.listId, 'listId'),
  };
}

export function validateMoveCardRequest(args: Record<string, unknown>): {
  cardId: string;
  listId: string;
} {
  if (!args.cardId || !args.listId) {
    throw new McpError(ErrorCode.InvalidParams, 'cardId and listId are required');
  }
  return {
    cardId: validateString(args.cardId, 'cardId'),
    listId: validateString(args.listId, 'listId'),
  };
}

export function validateAttachImageRequest(args: Record<string, unknown>): {
  cardId: string;
  imageUrl: string;
  name?: string;
} {
  if (!args.cardId || !args.imageUrl) {
    throw new McpError(ErrorCode.InvalidParams, 'cardId and imageUrl are required');
  }

  // Validate image URL format
  const imageUrl = validateString(args.imageUrl, 'imageUrl');
  try {
    new URL(imageUrl);
  } catch (e) {
    throw new McpError(ErrorCode.InvalidParams, 'imageUrl must be a valid URL');
  }

  return {
    cardId: validateString(args.cardId, 'cardId'),
    imageUrl: imageUrl,
    name: validateOptionalString(args.name),
  };
}

// Validate CreateChecklistOnCard
export function validateCreateChecklistRequest(args: Record<string, unknown>): {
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

// Validate UpdateCheckItemOnCard
export function validateUpdateCheckItemRequest(args: Record<string, unknown>): {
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

// Validate CreateCheckItemOnChecklist
export function validateCreateCheckItemOnChecklistRequest(args: Record<string, unknown>): {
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

// Validate Label actions
export function validateGetLabelRequest(args: Record<string, unknown>): { id: string } {
  if (typeof args.id !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'id must be a string');
  }
  return { id: args.id };
}

export function validateCreateLabelRequest(args: Record<string, unknown>): {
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
  return { name: args.name, color: args.color, idBoard: args.idBoard };
}

export function validateUpdateLabelRequest(args: Record<string, unknown>): {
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

// Validate Add/Remove Member actions
export function validateAddMemberToCardRequest(args: Record<string, unknown>): {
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

export function validateRemoveMemberFromCardRequest(args: Record<string, unknown>): {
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

// Validate GetLists with optional board override
export function validateGetListsRequest(args: Record<string, unknown>): { boardId?: string } {
  return {
    boardId: validateOptionalString((args as any).boardId),
  };
}
