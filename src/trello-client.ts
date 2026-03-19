import axios, { AxiosHeaders, AxiosInstance } from 'axios';
import { createTrelloRateLimiter } from './rate-limiter.js';
import {
  TrelloAction,
  TrelloAttachment,
  TrelloCard,
  TrelloCheckItem,
  TrelloChecklist,
  TrelloConfig,
  TrelloList,
  TrelloLabel,
  TrelloBoard,
  RateLimiter,
} from './types.js';

const DEFAULT_RETRY_DELAY_MS = 1000;
const MAX_RETRY_ATTEMPTS = 3;

export class TrelloClient {
  private readonly axiosInstance: AxiosInstance;
  private readonly rateLimiter: RateLimiter;

  constructor(private config: TrelloConfig) {
    this.axiosInstance = axios.create({
      baseURL: 'https://api.trello.com/1',
      params: {
        key: config.apiKey,
        token: config.token,
      },
    });

    this.rateLimiter = createTrelloRateLimiter();

    // Add rate limiting interceptor
    this.axiosInstance.interceptors.request.use(async config => {
      await this.rateLimiter.waitForAvailableToken();
      return config;
    });
  }

  private async handleRequest<T>(request: () => Promise<T>, attempt = 0): Promise<T> {
    try {
      return await request();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const { response } = error;

        if (response?.status === 429 && attempt < MAX_RETRY_ATTEMPTS) {
          await new Promise(resolve =>
            setTimeout(resolve, this.getRetryDelayMs(response.headers, attempt))
          );
          return this.handleRequest(request, attempt + 1);
        }
        const errorMessage = response?.data?.message ?? response?.statusText ?? error.message;
        throw new Error(`Trello API error: ${errorMessage}`);
      }
      throw error;
    }
  }

  private getRetryDelayMs(
    headers: AxiosHeaders | Record<string, unknown>,
    attempt: number
  ): number {
    const retryAfterValue =
      headers instanceof AxiosHeaders ? headers.get('retry-after') : headers['retry-after'];

    if (typeof retryAfterValue === 'string') {
      const seconds = Number(retryAfterValue);

      if (!Number.isNaN(seconds) && seconds >= 0) {
        return Math.max(DEFAULT_RETRY_DELAY_MS, seconds * 1000);
      }
    }

    return DEFAULT_RETRY_DELAY_MS * (attempt + 1);
  }

  async getCardsByList(listId: string): Promise<TrelloCard[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/lists/${listId}/cards`);
      return response.data;
    });
  }

  async getLists(boardIdOverride?: string): Promise<TrelloList[]> {
    const boardId = boardIdOverride ?? this.config.boardId;
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/boards/${boardId}/lists`);
      return response.data;
    });
  }

  async getRecentActivity(limit?: number, boardIdOverride?: string): Promise<TrelloAction[]> {
    const boardId = boardIdOverride ?? this.config.boardId;
    const paramLimit = limit ?? 10;
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/boards/${boardId}/actions`, {
        params: { limit: paramLimit },
      });
      return response.data;
    });
  }

  async addCard(params: {
    listId: string;
    name: string;
    description?: string;
    dueDate?: string;
    labels?: string[];
    members?: string[];
  }): Promise<TrelloCard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post('/cards', {
        idList: params.listId,
        name: params.name,
        desc: params.description,
        due: params.dueDate,
        idLabels: params.labels,
        idMembers: params.members,
      });
      return response.data;
    });
  }

  async updateCard(params: {
    cardId: string;
    name?: string;
    description?: string;
    dueDate?: string;
    labels?: string[];
    members?: string[];
  }): Promise<TrelloCard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/cards/${params.cardId}`, {
        name: params.name,
        desc: params.description,
        due: params.dueDate,
        idLabels: params.labels,
        idMembers: params.members,
      });
      return response.data;
    });
  }

  async archiveCard(cardId: string): Promise<TrelloCard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/cards/${cardId}`, {
        closed: true,
      });
      return response.data;
    });
  }

  async moveCard(cardId: string, listId: string): Promise<TrelloCard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/cards/${cardId}`, {
        idList: listId,
      });
      return response.data;
    });
  }

  async addList(name: string, boardIdOverride?: string): Promise<TrelloList> {
    const boardId = boardIdOverride ?? this.config.boardId;
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post('/lists', {
        name,
        idBoard: boardId,
      });
      return response.data;
    });
  }

  async archiveList(listId: string): Promise<TrelloList> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/lists/${listId}/closed`, {
        value: true,
      });
      return response.data;
    });
  }

  async getMyCards(): Promise<TrelloCard[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get('/members/me/cards');
      return response.data;
    });
  }

  async attachImageToCard(
    cardId: string,
    imageUrl: string,
    name?: string
  ): Promise<TrelloAttachment> {
    return this.handleRequest(async () => {
      // Attaching an image directly from URL without downloading it
      const response = await this.axiosInstance.post(`/cards/${cardId}/attachments`, {
        url: imageUrl,
        name: name || 'Image Attachment',
      });
      return response.data;
    });
  }

  async createChecklistOnCard(
    cardId: string,
    name?: string,
    idChecklistSource?: string,
    pos?: string | number
  ): Promise<TrelloChecklist> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post(`/cards/${cardId}/checklists`, {
        name,
        idChecklistSource,
        pos,
      });
      return response.data;
    });
  }

  async updateCheckItemOnCard(params: {
    cardId: string;
    idCheckItem: string;
    name?: string;
    state?: string;
    idChecklist?: string;
    pos?: string | number;
    due?: string;
    dueReminder?: number;
    idMember?: string;
  }): Promise<TrelloCheckItem> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(
        `/cards/${params.cardId}/checkItem/${params.idCheckItem}`,
        {
          name: params.name,
          state: params.state,
          idChecklist: params.idChecklist,
          pos: params.pos,
          due: params.due,
          dueReminder: params.dueReminder,
          idMember: params.idMember,
        }
      );
      return response.data;
    });
  }

  async createCheckItemOnChecklist(params: {
    checklistId: string;
    name: string;
    pos?: string | number;
    checked?: boolean;
    due?: string;
    dueReminder?: number;
    idMember?: string;
  }): Promise<TrelloCheckItem> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post(
        `/checklists/${params.checklistId}/checkItems`,
        {
          name: params.name,
          pos: params.pos,
          checked: params.checked,
          due: params.due,
          dueReminder: params.dueReminder,
          idMember: params.idMember,
        }
      );
      return response.data;
    });
  }

  async createLabel(params: {
    name: string;
    color: string;
    idBoard: string;
  }): Promise<TrelloLabel> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post('/labels', {
        name: params.name,
        color: params.color,
        idBoard: params.idBoard,
      });
      return response.data;
    });
  }

  async getLabel(labelId: string): Promise<TrelloLabel> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get(`/labels/${labelId}`);
      return response.data;
    });
  }

  async updateLabel(params: { id: string; name?: string; color?: string }): Promise<TrelloLabel> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.put(`/labels/${params.id}`, {
        name: params.name,
        color: params.color,
      });
      return response.data;
    });
  }

  async addMemberToCard(cardId: string, memberId: string): Promise<TrelloCard> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post(`/cards/${cardId}/idMembers`, {
        value: memberId,
      });
      return response.data;
    });
  }

  async removeMemberFromCard(cardId: string, memberId: string): Promise<unknown> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.delete(`/cards/${cardId}/idMembers/${memberId}`);
      return response.data;
    });
  }

  // Get all boards that the authenticated member belongs to
  async getBoards(): Promise<TrelloBoard[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get('/members/me/boards');
      return response.data;
    });
  }
}
