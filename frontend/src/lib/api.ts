import type {
  AskAiResponse,
  CalculationSummary,
  ChatMessage,
  ClientInputs,
  SavedScenario,
} from '@/types/calculator';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ||
  'http://localhost:3001/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as {
        message?: string | string[];
      };
      if (Array.isArray(body.message)) {
        message = body.message.join('. ');
      } else if (typeof body.message === 'string') {
        message = body.message;
      }
    } catch {
      // ignore JSON parse errors
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export const api = {
  calculate(inputs: ClientInputs): Promise<CalculationSummary> {
    return request<CalculationSummary>('/calculate', {
      method: 'POST',
      body: JSON.stringify(inputs),
    });
  },

  listScenarios(): Promise<SavedScenario[]> {
    return request<SavedScenario[]>('/scenarios');
  },

  createScenario(name: string, inputs: ClientInputs): Promise<SavedScenario> {
    return request<SavedScenario>('/scenarios', {
      method: 'POST',
      body: JSON.stringify({ name, ...inputs }),
    });
  },

  updateScenario(
    id: string,
    payload: Partial<ClientInputs> & { name?: string },
  ): Promise<SavedScenario> {
    return request<SavedScenario>(`/scenarios/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteScenario(id: string): Promise<{ deleted: boolean; id: string }> {
    return request<{ deleted: boolean; id: string }>(`/scenarios/${id}`, {
      method: 'DELETE',
    });
  },

  askAi(payload: {
    question: string;
    inputs: ClientInputs;
    scenarioId?: string;
    history?: Array<Pick<ChatMessage, 'role' | 'content'>>;
  }): Promise<AskAiResponse> {
    return request<AskAiResponse>('/ai/ask', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};