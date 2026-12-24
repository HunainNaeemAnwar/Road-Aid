import {
  DEFAULT_LLM_TIMEOUT_MS,
  TriageResultSchema,
  type JobInput,
  type TriageResult,
} from '@/core/contracts';
import {
  createTriageChatModel,
  detectMajorFault,
  heuristicTriage,
  type StructuredTriageModelLike,
} from '@/core/llm';
import { getLandmarkById } from '@/core/pricing';

export interface TriageExecutionResult {
  triage: TriageResult;
  fallbackUsed: boolean;
}

export interface RunTriageOptions {
  timeoutMs?: number;
  model?: StructuredTriageModelLike;
}

const TRIAGE_SYSTEM_PROMPT = `You are Road-Aid KHI triage coordinator for Karachi roadside rescues.
Extract ONLY structured JSON matching the schema:
{
  "vehicle": "bike" | "car",
  "service": "puncture" | "battery_jumpstart" | "safe_spot_push" | "mechanical_tow",
  "riskLevel": "LOW" | "MEDIUM" | "HIGH",
  "riskFlags": string[],
  "reply": string,
  "confidence": number (0..1),
  "majorFaultDetected": boolean
}
Rules:
- Parse Roman Urdu, Urdu-English mix, or English panic text.
- MAJOR FAULT CATCH: If headlights are bright/working while engine cranks and won't start, OR engine is overheating/smoking, OR fuel pump failure is described, set service="mechanical_tow" and majorFaultDetected=true.
- Set riskLevel="HIGH" if solo, late night, female/family stranded, or high-speed highway/flyover risk is indicated.
- NEVER calculate or mention prices, OTPs, ETAs, distances, or phone numbers.`;

function enforceMajorFaultGuard(
  result: TriageResult,
  text: string
): TriageResult {
  if (!detectMajorFault(text)) {
    return result;
  }
  return {
    ...result,
    service: 'mechanical_tow',
    majorFaultDetected: true,
    reply:
      result.reply ||
      'Major mechanical fault detected. Routing a senior mechanic/tow unit.',
  };
}

export async function runTriage(
  input: JobInput,
  options?: RunTriageOptions
): Promise<TriageExecutionResult> {
  const landmark = getLandmarkById(input.landmarkId);
  const rawText = input.text?.trim() ?? '';

  if (!rawText && input.quickTap) {
    const quick = heuristicTriage(
      `${input.quickTap.vehicle} ${input.quickTap.service} at ${landmark.name}`,
      input.quickTap
    );
    return {
      triage: quick,
      fallbackUsed: false,
    };
  }

  const timeoutMs =
    options?.timeoutMs ??
    (Number(process.env.LLM_TIMEOUT_MS) || DEFAULT_LLM_TIMEOUT_MS);

  const model = options?.model ?? createTriageChatModel();
  const structured = model.withStructuredOutput(TriageResultSchema);

  const controller = new AbortController();
  let timerId: ReturnType<typeof setTimeout> | undefined;

  try {
    const messages: Array<['system' | 'human', string]> = [
      ['system', TRIAGE_SYSTEM_PROMPT],
      [
        'human',
        `Landmark: ${landmark.name} (${landmark.corridor})\nUser report: ${rawText}`,
      ],
    ];

    const timeoutPromise = new Promise<never>((_, reject) => {
      timerId = setTimeout(() => {
        controller.abort();
        reject(new Error(`LLM triage timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    const rawOutput = await Promise.race([
      structured.invoke(messages, { signal: controller.signal }),
      timeoutPromise,
    ]);

    const parsed = TriageResultSchema.safeParse(rawOutput);
    if (!parsed.success) {
      throw new Error('Invalid LLM structured triage payload');
    }

    return {
      triage: enforceMajorFaultGuard(parsed.data, rawText),
      fallbackUsed: false,
    };
  } catch {
    return {
      triage: heuristicTriage(rawText, input.quickTap),
      fallbackUsed: true,
    };
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}
