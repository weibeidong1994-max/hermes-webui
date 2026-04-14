// Message types
export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: number;
}

// Session types
export interface Session {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
  message_count: number;
}

// Config types
export type ConfigSection = 'model' | 'agent' | 'terminal' | 'platforms';

export interface ModelConfig {
  provider: string;
  model: string;
  api_key?: string;
  base_url?: string;
}

export interface AgentConfig {
  max_iterations: number;
  enabled_toolsets: string[];
  system_prompt?: string;
}

export interface TerminalConfig {
  enabled: boolean;
  timeout: number;
}

export interface PlatformConfig {
  api_server: {
    enabled: boolean;
    host: string;
    port: number;
    cors_origins: string[];
  };
  telegram?: {
    enabled: boolean;
    token?: string;
  };
  discord?: {
    enabled: boolean;
    token?: string;
  };
  slack?: {
    enabled: boolean;
    token?: string;
  };
}

export interface Config {
  model: ModelConfig;
  agent: AgentConfig;
  terminal: TerminalConfig;
  platforms: PlatformConfig;
}

// Chat completion types (OpenAI compatible)
export interface ChatCompletionRequest {
  model: string;
  messages: Array<{ role: string; content: string }>;
  stream?: boolean;
}

export interface ChatCompletionChunk {
  id: string;
  object: 'chat.completion.chunk';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    delta: {
      role?: string;
      content?: string;
    };
    finish_reason: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// API response types
export interface ApiResponse<T> {
  data?: T;
  error?: {
    message: string;
    type: string;
    code?: string;
  };
}

// Cron job types
export interface CronJob {
  id: string;
  name: string;
  schedule: string;
  prompt: string;
  deliver: string;
  enabled: boolean;
  last_run?: number;
  next_run?: number;
}
