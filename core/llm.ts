import {
  SimpleChatModel,
  type BaseChatModelCallOptions,
} from '@langchain/core/language_models/chat_models';
import type { CallbackManagerForLLMRun } from '@langchain/core/callbacks/manager';
import type { BaseLanguageModelInput } from '@langchain/core/language_models/base';
import type { BaseMessage } from '@langchain/core/messages';
import { RunnableLambda, type Runnable } from '@langchain/core/runnables';
import type { z } from 'zod';
import {
  TriageResultSchema,
  type QuickTap,
  type RiskLevel,
  type ServiceType,
  type TriageResult,
  type VehicleType,
} from '@/core/contracts';

export type LlmProvider = 'mock' | 'google' | 'openai' | 'anthropic';

export class MissingLlmKeyError extends Error {
  constructor(provider: LlmProvider) {
    super(`LLM_API_KEY is missing for provider "${provider}".`);
    this.name = 'MissingLlmKeyError';
  }
}

export interface LlmFactoryConfig {
  provider: LlmProvider;
  model: string;
  apiKey: string;
}

const DEFAULT_MODELS: Record<LlmProvider, string> = {
  mock: 'mock-roadaid-v1',
  google: 'gemini-2.0-flash-lite',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
};

const MAJOR_FAULT_PATTERNS = [
  /\boverheat(ing)?\b/i,
  /\bgaram\b/i,
  /\bdhuan\b/i,
  /\bsmoke\b/i,
  /\bradiator\b/i,
  /\bfuel\s*pump\b/i,
  /\btiming\s*belt\b/i,
  /\bgear\s*box\b/i,
];

const BRIGHT_LIGHTS_PATTERNS = [
  /\bbright\b/i,
  /\btez\b/i,
  /\bfull\s*light/i,
  /\blights?\s*(ok|fine|working|on|bright|tez)/i,
];

const CRANKING_NO_START_PATTERNS = [
  /\bcrank(ing)?\b/i,
  /\bself\b/i,
  /\bstart\s*nahi\b/i,
  /\bwon'?t\s*start\b/i,
];

export function detectMajorFault(text: string): boolean {
  if (MAJOR_FAULT_PATTERNS.some((re) => re.test(text))) {
    return true;
  }
  const hasBrightLights = BRIGHT_LIGHTS_PATTERNS.some((re) => re.test(text));
  const hasCrankingNoStart = CRANKING_NO_START_PATTERNS.some((re) =>
    re.test(text)
  );
  return hasBrightLights && hasCrankingNoStart;
}

export function heuristicTriage(
  text: string,
  quickTap?: QuickTap
): TriageResult {
  const lower = text.toLowerCase();

  const vehicle: VehicleType =
    quickTap?.vehicle ??
    (/\b(bike|motorcycle|70cc|125|cd70|ybr|scooty|motor\s*cycle)\b/i.test(
      lower
    )
      ? 'bike'
      : 'car');

  const majorFault = detectMajorFault(lower);

  let service: ServiceType;
  if (majorFault) {
    service = 'mechanical_tow';
  } else if (quickTap?.service) {
    service = quickTap.service;
  } else if (/\b(puncture|tyre|tire|flat|hawa|panchar)\b/i.test(lower)) {
    service = 'puncture';
  } else if (/\b(push|dhakka|safe\s*spot|pump\s*tak)\b/i.test(lower)) {
    service = 'safe_spot_push';
  } else if (/\b(tow|mechanic|engine|overheat|fuel\s*pump)\b/i.test(lower)) {
    service = 'mechanical_tow';
  } else if (
    /\b(battery|jump|jumpstart|dim|self|start\s*nahi|band\s*ho\s*gayi|band\s*hai)\b/i.test(
      lower
    )
  ) {
    service = 'battery_jumpstart';
  } else {
    service = vehicle === 'bike' ? 'puncture' : 'battery_jumpstart';
  }

  const riskFlags: string[] = [];
  if (
    /\b(raat|night|midnight|2\s*baje|3\s*baje|1\s*baje|andhera|dark|late)\b/i.test(
      lower
    )
  ) {
    riskFlags.push('late_night');
  }
  if (/\b(akel[ai]|solo|alone|female|family|aurat|lady)\b/i.test(lower)) {
    riskFlags.push('solo_driver');
  }
  if (/\b(highway|flyover|karsaz|shahrah|unsafe|sunsan)\b/i.test(lower)) {
    riskFlags.push('high_speed_corridor');
  }

  let riskLevel: RiskLevel = 'LOW';
  if (
    riskFlags.includes('late_night') ||
    riskFlags.includes('solo_driver') ||
    riskFlags.length >= 2
  ) {
    riskLevel = 'HIGH';
  } else if (riskFlags.length === 1 || majorFault) {
    riskLevel = 'MEDIUM';
  }

  const reply = majorFault
    ? 'Symptoms indicate a non-battery mechanical fault. Routing a senior mechanic/tow unit instead of a basic bike rider.'
    : riskLevel === 'HIGH'
      ? 'High-risk breakdown detected. Follow the safety directive below while we dispatch a verified 2+ staff workshop.'
      : 'Issue identified. Dispatching the closest verified 2+ staff partner workshop.';

  return TriageResultSchema.parse({
    vehicle,
    service,
    riskLevel,
    riskFlags,
    reply,
    confidence: text.trim().length > 0 ? 0.91 : 0.85,
    majorFaultDetected: majorFault || service === 'mechanical_tow',
  });
}

function readLlmConfig(): LlmFactoryConfig {
  const rawProvider = (process.env.LLM_PROVIDER || 'mock').toLowerCase();
  const provider: LlmProvider =
    rawProvider === 'google' ||
    rawProvider === 'openai' ||
    rawProvider === 'anthropic'
      ? rawProvider
      : 'mock';

  return {
    provider,
    model: process.env.LLM_MODEL?.trim() || DEFAULT_MODELS[provider],
    apiKey: process.env.LLM_API_KEY?.trim() || '',
  };
}

function extractMessagesText(input: BaseLanguageModelInput): {
  system: string;
  user: string;
} {
  if (typeof input === 'string') {
    return { system: '', user: input };
  }
  if (Array.isArray(input)) {
    let system = '';
    const userParts: string[] = [];
    for (const msg of input) {
      if (typeof msg === 'string') {
        userParts.push(msg);
      } else if (Array.isArray(msg)) {
        const [role, content] = msg;
        if (role === 'system') {
          system = String(content);
        } else {
          userParts.push(String(content));
        }
      } else if ('_getType' in msg && typeof msg._getType === 'function') {
        const role = msg._getType();
        const text =
          typeof msg.content === 'string'
            ? msg.content
            : JSON.stringify(msg.content);
        if (role === 'system') {
          system = text;
        } else {
          userParts.push(text);
        }
      } else if ('content' in msg) {
        userParts.push(String((msg as { content: unknown }).content));
      }
    }
    return { system, user: userParts.join('\n') };
  }
  if (
    input &&
    typeof input === 'object' &&
    'toChatMessages' in input &&
    typeof input.toChatMessages === 'function'
  ) {
    return extractMessagesText(input.toChatMessages());
  }
  return { system: '', user: String(input) };
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

async function callRemoteJsonLlm(
  config: LlmFactoryConfig,
  system: string,
  user: string,
  signal?: AbortSignal
): Promise<string> {
  if (!config.apiKey) {
    throw new MissingLlmKeyError(config.provider);
  }

  if (config.provider === 'google') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`Google LLM HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  }

  if (config.provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          { role: 'user', content: user },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI LLM HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? '';
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 400,
      temperature: 0,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });
  if (!res.ok) {
    throw new Error(`Anthropic LLM HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    content?: Array<{ text?: string }>;
  };
  return data.content?.[0]?.text ?? '';
}

export class RoadAidChatModel extends SimpleChatModel<BaseChatModelCallOptions> {
  private readonly config: LlmFactoryConfig;

  constructor(config?: Partial<LlmFactoryConfig>) {
    super({});
    const envConfig = readLlmConfig();
    this.config = {
      provider: config?.provider ?? envConfig.provider,
      model: config?.model ?? envConfig.model,
      apiKey: config?.apiKey ?? envConfig.apiKey,
    };
  }

  _llmType(): string {
    return `roadaid-${this.config?.provider ?? readLlmConfig().provider}`;
  }

  async _call(
    messages: BaseMessage[],
    options: this['ParsedCallOptions'],
    _runManager?: CallbackManagerForLLMRun
  ): Promise<string> {
    const { system, user } = extractMessagesText(messages);
    if (this.config.provider === 'mock') {
      return JSON.stringify(heuristicTriage(user));
    }
    return callRemoteJsonLlm(this.config, system, user, options.signal);
  }

  override withStructuredOutput<RunOutput extends Record<string, unknown>>(
    schema: z.ZodType<RunOutput>
  ): Runnable<BaseLanguageModelInput, RunOutput> {
    return RunnableLambda.from<BaseLanguageModelInput, RunOutput>(
      async (input, config) => {
        const { system, user } = extractMessagesText(input);
        const signal = config?.signal;
        if (this.config.provider === 'mock') {
          return schema.parse(heuristicTriage(user));
        }
        const rawText = await callRemoteJsonLlm(
          this.config,
          system,
          user,
          signal
        );
        const parsedJson = JSON.parse(stripJsonFences(rawText));
        return schema.parse(parsedJson);
      }
    ) as unknown as Runnable<BaseLanguageModelInput, RunOutput>;
  }
}

export interface StructuredTriageModelLike {
  withStructuredOutput(schema: typeof TriageResultSchema): {
    invoke(
      input: BaseLanguageModelInput,
      options?: { signal?: AbortSignal }
    ): Promise<unknown>;
  };
}

export function createTriageChatModel(
  config?: Partial<LlmFactoryConfig>
): StructuredTriageModelLike {
  return new RoadAidChatModel(config) as unknown as StructuredTriageModelLike;
}
