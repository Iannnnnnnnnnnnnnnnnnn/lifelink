import { request, type ApiResult } from './request';

export interface SpacePhoto {
  id: number;
  postId: number;
  userId: number;
  author: string;
  createdAt: string;
  sortOrder: number;
  thumbnailUrl: string;
  url: string;
  caption: string;
}

export interface Entry {
  type: 'MOMENT' | 'TODO' | 'EVENT' | 'DATE' | 'PLAN';
  id: number;
  date: string;
  title: string;
}

export interface MonthReview {
  entries: Entry[];
  photos: SpacePhoto[];
  nearestMonth?: string;
}

export function getPhotos(space: number, params: { author?: number; month?: string; before?: number; size?: number }) {
  return request.get<ApiResult<SpacePhoto[]>>(`/api/relationships/${space}/photos`, { params });
}

export function getReview(space: number, month: string) {
  return request.get<ApiResult<MonthReview>>(`/api/relationships/${space}/month-review`, { params: { month } });
}

export function getNextPlan(space: number) {
  return request.get<ApiResult<Entry | null>>(`/api/relationships/${space}/next-plan`);
}

export function sourcePath(space: number, type: string, id: number, date?: string, parentId?: number) {
  switch (type) {
    case 'MOMENT': return `/daily/${id}`;
    case 'EVENT': return `/anniversaries/${id}`;
    case 'TODO': return `/relationships/${space}/todos?todoId=${id}`;
    case 'DATE': return `/relationships/${space}/dating-records?recordId=${id}`;
    case 'COMMENT': return parentId ? `/daily/${parentId}?commentId=${id}` : undefined;
    case 'BILL': return `/finance/transactions?scope=space&spaceId=${space}&month=${date?.slice(0, 7)}&transactionId=${id}`;
    case 'PLAN': return `/relationships/${space}/calendar?date=${date}`;
  }
}
