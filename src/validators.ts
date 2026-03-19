import { ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';

type RequestArgs = Record<string, unknown>;

function invalidParams(message: string): never {
  throw new McpError(ErrorCode.InvalidParams, message);
}

function requireString(args: RequestArgs, field: string): string {
  const value = args[field];

  if (typeof value !== 'string' || value.trim().length === 0) {
    invalidParams(`${field} must be a non-empty string`);
  }

  return value;
}

function optionalString(args: RequestArgs, field: string): string | undefined {
  const value = args[field];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'string') {
    invalidParams(`${field} must be a string`);
  }

  return value;
}

function optionalNumber(args: RequestArgs, field: string): number | undefined {
  const value = args[field];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'number' || Number.isNaN(value)) {
    invalidParams(`${field} must be a number`);
  }

  return value;
}

function optionalBoolean(args: RequestArgs, field: string): boolean | undefined {
  const value = args[field];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'boolean') {
    invalidParams(`${field} must be a boolean`);
  }

  return value;
}

function optionalStringArray(args: RequestArgs, field: string): string[] | undefined {
  const value = args[field];

  if (value === undefined) {
    return undefined;
  }

  if (!Array.isArray(value) || !value.every(item => typeof item === 'string')) {
    invalidParams(`${field} must be an array of strings`);
  }

  return value;
}

function optionalStringOrNumber(args: RequestArgs, field: string): string | number | undefined {
  const value = args[field];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'string' && typeof value !== 'number') {
    invalidParams(`${field} must be a string or number`);
  }

  return value;
}

function validateUrl(value: string, field: string): string {
  try {
    new URL(value);
    return value;
  } catch {
    invalidParams(`${field} must be a valid URL`);
  }
}

export function validateGetCardsListRequest(args: RequestArgs): { listId: string } {
  return {
    listId: requireString(args, 'listId'),
  };
}

export function validateGetListsRequest(args: RequestArgs): { boardId?: string } {
  return {
    boardId: optionalString(args, 'boardId'),
  };
}

export function validateGetRecentActivityRequest(args: RequestArgs): {
  limit?: number;
  boardId?: string;
} {
  return {
    limit: optionalNumber(args, 'limit'),
    boardId: optionalString(args, 'boardId'),
  };
}

export function validateAddCardRequest(args: RequestArgs): {
  listId: string;
  name: string;
  description?: string;
  dueDate?: string;
  labels?: string[];
} {
  return {
    listId: requireString(args, 'listId'),
    name: requireString(args, 'name'),
    description: optionalString(args, 'description'),
    dueDate: optionalString(args, 'dueDate'),
    labels: optionalStringArray(args, 'labels'),
  };
}

export function validateUpdateCardRequest(args: RequestArgs): {
  cardId: string;
  name?: string;
  description?: string;
  dueDate?: string;
  labels?: string[];
} {
  return {
    cardId: requireString(args, 'cardId'),
    name: optionalString(args, 'name'),
    description: optionalString(args, 'description'),
    dueDate: optionalString(args, 'dueDate'),
    labels: optionalStringArray(args, 'labels'),
  };
}

export function validateArchiveCardRequest(args: RequestArgs): { cardId: string } {
  return {
    cardId: requireString(args, 'cardId'),
  };
}

export function validateAddListRequest(args: RequestArgs): {
  name: string;
  boardId?: string;
} {
  return {
    name: requireString(args, 'name'),
    boardId: optionalString(args, 'boardId'),
  };
}

export function validateArchiveListRequest(args: RequestArgs): { listId: string } {
  return {
    listId: requireString(args, 'listId'),
  };
}

export function validateMoveCardRequest(args: RequestArgs): {
  cardId: string;
  listId: string;
} {
  return {
    cardId: requireString(args, 'cardId'),
    listId: requireString(args, 'listId'),
  };
}

export function validateAttachImageRequest(args: RequestArgs): {
  cardId: string;
  imageUrl: string;
  name?: string;
} {
  const imageUrl = validateUrl(requireString(args, 'imageUrl'), 'imageUrl');

  return {
    cardId: requireString(args, 'cardId'),
    imageUrl,
    name: optionalString(args, 'name'),
  };
}

export function validateCreateChecklistRequest(args: RequestArgs): {
  cardId: string;
  name?: string;
  idChecklistSource?: string;
  pos?: string | number;
} {
  return {
    cardId: requireString(args, 'cardId'),
    name: optionalString(args, 'name'),
    idChecklistSource: optionalString(args, 'idChecklistSource'),
    pos: optionalStringOrNumber(args, 'pos'),
  };
}

export function validateUpdateCheckItemRequest(args: RequestArgs): {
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
  return {
    cardId: requireString(args, 'cardId'),
    idCheckItem: requireString(args, 'idCheckItem'),
    name: optionalString(args, 'name'),
    state: optionalString(args, 'state'),
    idChecklist: optionalString(args, 'idChecklist'),
    pos: optionalStringOrNumber(args, 'pos'),
    due: optionalString(args, 'due'),
    dueReminder: optionalNumber(args, 'dueReminder'),
    idMember: optionalString(args, 'idMember'),
  };
}

export function validateCreateCheckItemOnChecklistRequest(args: RequestArgs): {
  checklistId: string;
  name: string;
  pos?: string | number;
  checked?: boolean;
  due?: string;
  dueReminder?: number;
  idMember?: string;
} {
  return {
    checklistId: requireString(args, 'checklistId'),
    name: requireString(args, 'name'),
    pos: optionalStringOrNumber(args, 'pos'),
    checked: optionalBoolean(args, 'checked'),
    due: optionalString(args, 'due'),
    dueReminder: optionalNumber(args, 'dueReminder'),
    idMember: optionalString(args, 'idMember'),
  };
}

export function validateGetLabelRequest(args: RequestArgs): { id: string } {
  return {
    id: requireString(args, 'id'),
  };
}

export function validateCreateLabelRequest(args: RequestArgs): {
  name: string;
  color: string;
  idBoard: string;
} {
  return {
    name: requireString(args, 'name'),
    color: requireString(args, 'color'),
    idBoard: requireString(args, 'idBoard'),
  };
}

export function validateUpdateLabelRequest(args: RequestArgs): {
  id: string;
  name?: string;
  color?: string;
} {
  return {
    id: requireString(args, 'id'),
    name: optionalString(args, 'name'),
    color: optionalString(args, 'color'),
  };
}

export function validateAddMemberToCardRequest(args: RequestArgs): {
  cardId: string;
  memberId: string;
} {
  return {
    cardId: requireString(args, 'cardId'),
    memberId: requireString(args, 'memberId'),
  };
}

export function validateRemoveMemberFromCardRequest(args: RequestArgs): {
  cardId: string;
  memberId: string;
} {
  return {
    cardId: requireString(args, 'cardId'),
    memberId: requireString(args, 'memberId'),
  };
}
