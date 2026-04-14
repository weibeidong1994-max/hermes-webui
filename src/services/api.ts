import type { Message, Session, Config, ChatCompletionChunk } from './types';

const API_BASE = '';

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: response.statusText } }));
      throw new Error(error.error?.message || response.statusText);
    }

    return response.json();
  }

  // Chat completions (streaming via SSE)
  async *streamChat(
    messages: Array<{ role: string; content: string }>,
    model: string = 'hermes-agent',
    onToolProgress?: (event: { tool: string; emoji: string; label: string }) => void
  ): AsyncGenerator<string> {
    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: response.statusText } }));
      throw new Error(error.error?.message || response.statusText);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      // Keep the last (possibly incomplete) line in the buffer
      buffer = lines.pop() || '';

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]!;

        if (line.startsWith('event: hermes.tool.progress')) {
          // The next non-empty line should be the data payload
          const dataLine = lines[++i];
          if (dataLine?.startsWith('data: ')) {
            try {
              const progress = JSON.parse(dataLine.slice(6));
              onToolProgress?.(progress);
            } catch {
              // Skip malformed JSON
            }
          }
          continue;
        }

        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') return;

          try {
            const chunk: ChatCompletionChunk = JSON.parse(data);
            const content = chunk.choices[0]?.delta?.content;
            if (content) yield content;
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }
  }

  // Sessions
  async listSessions(): Promise<Session[]> {
    const response = await this.request<{ sessions: Session[] }>('/api/sessions');
    return response.sessions || [];
  }

  async getSession(sessionId: string): Promise<Session | null> {
    try {
      return await this.request<Session>(`/api/sessions/${sessionId}`);
    } catch {
      return null;
    }
  }

  async getSessionMessages(sessionId: string): Promise<Message[]> {
    const response = await this.request<{ messages: Message[] }>(`/api/sessions/${sessionId}/messages`);
    return response.messages || [];
  }

  async deleteSession(sessionId: string): Promise<boolean> {
    try {
      await this.request(`/api/sessions/${sessionId}`, { method: 'DELETE' });
      return true;
    } catch {
      return false;
    }
  }

  // Config
  async getConfig(): Promise<Config> {
    return this.request<Config>('/api/config');
  }

  async updateConfig(config: Partial<Config>): Promise<Config> {
    return this.request<Config>('/api/config', {
      method: 'PATCH',
      body: JSON.stringify(config),
    });
  }

  // Health check
  async healthCheck(): Promise<{ status: string }> {
    return this.request<{ status: string }>('/health');
  }
}

export const api = new ApiClient(API_BASE);
