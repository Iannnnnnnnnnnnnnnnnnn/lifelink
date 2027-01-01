import { ApiResult, request } from './request';

export interface MemoryReference {
  sourceType: string;
  sourceId: number;
  date?: string;
  parentId?: number;
  content: string;
}

export interface MemoryAiChatResponse {
  answer: string;
  references: MemoryReference[];
}

export interface MemoryBuildResponse {
  sourceCount: number;
  chunkCount: number;
}

export interface MemoryStatus {
  sourceCount: number;
  availableCount: number;
  completedAt?: string;
  building: boolean;
}

export function getMemoryStatus(space: number) {
  return request.get<ApiResult<MemoryStatus>>(`/api/ai/memory/status/${space}`);
}

export function buildMemoryKnowledgeBase(spaceId: number) {
  return request.post<ApiResult<MemoryBuildResponse>>(`/api/ai/memory/build/${spaceId}`, null, { timeout: 300000 });
}

export function askMemoryAssistant(spaceId: number, question: string) {
  return request.post<ApiResult<MemoryAiChatResponse>>('/api/ai/chat', { spaceId, question }, { timeout: 90000 });
}
