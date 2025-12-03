export interface Topic {
  id: number;
  title: string;
  description: string;
}

export interface GeneratedContent {
  topicId: number;
  markdown: string;
  lastUpdated: number;
  groundingUrls: string[];
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export interface AppState {
  selectedTopicId: number | null;
  contents: Record<number, GeneratedContent>;
  status: GenerationStatus;
  error?: string;
}