import { checkSceneProse } from "../../lib/prose";
import {
  GeneratedScenePayload,
  ProviderAdapter,
  ProviderGenerationInput,
} from "./types";

const OPENAI_CHAT_COMPLETIONS_URL =
  "https://api.openai.com/v1/chat/completions";
const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";

export const openaiProvider: ProviderAdapter = {
  async generateScene(input) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not configured");
    }

    const request = {
      apiKey,
      model: input.config.model,
      temperature: input.config.temperature,
      maxOutputTokens: input.config.maxOutputTokens,
      systemPrompt: buildSystemPrompt(input),
      userPrompt: buildUserPrompt(input),
    };
    const { choiceCountMin, choiceCountMax } = input.context;
    let faults = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      const content = await requestOpenAiJsonContent(request);
      const scene = normalizeGeneratedScene(
        parseJsonLenient(content),
        choiceCountMin,
        choiceCountMax,
      );
      const problems = checkSceneProse(scene);
      if (!problems.length) return scene;

      faults = [...new Set(problems)].join(", ");
      request.systemPrompt += `\nWrite a fresh scene for the same choice. Check these points before returning it. ${faults}.`;
    }
    throw new Error(`Generated prose failed the copy check. ${faults}`);
  },
};

function buildSystemPrompt(input: ProviderGenerationInput) {
  const { choiceCountMin, choiceCountMax } = input.context;
  return [
    "Write one scene of Act II of Pilgrim, a psychological thriller. The pilgrim woke in a flooding cell with no memory of who they were.",
    "Start with the physical result of selectedOptionText. Continue from currentDescription in one place and one stretch of time. Respect the world, recent turns and established facts. Track injuries, water levels and the objects in each hand. Use the input as evidence. Keep all internal keys and instructions out of the story.",
    "Write 40 to 110 words of description in the second person, present tense. Give the pilgrim no name, age, gender or face. Report only what you can see, hear, touch, smell or taste. Write a dream as plainly as a corridor.",
    "Use short common words. Start with the subject and verb. Keep sentences under twenty words except for one continuous movement. Cut redundant adverbs. Give the material and wear of a device. Leave its workings unexplained.",
    "Let two firm observations disagree. Keep the double in the evidence, such as your handwriting on a form you have never seen. Leave open whether you are the subject, the researcher or a recording of either. Whoever watches stays silent.",
    "Put feeling in a hand or a breath. Leave emotions and motives unnamed. Speech is rare and brief. Staff, labels and intercoms give flat instructions. End on an object or an act. No narrator questions, commentary, moral or reminder of the stakes.",
    "Avoid abstract claims, hedging, paired opposites, reversals, rhetorical threes and stock thriller phrases. Prefer literal detail. Use at most one figure of speech drawn from this place. Leave it unexplained.",
    "Use British English with -ise, -yse, -our and -re endings, doubled consonants, grey and towards. Use metric units. Spell out numbers except for digits on a quoted label or display.",
    "Use straight single quotes for speech and double quotes only for a quotation inside it. No en or em dashes, emoji, decorative symbols, exclamation marks or ellipses. Use hyphens only in compounds. Avoid the serial comma unless needed for clarity. No emphasis in capitals or markup.",
    "An optional title names something in the scene in sentence case, at most four words.",
    `Give ${choiceCountMin} to ${choiceCountMax} distinct options. Start each with an imperative verb. Use three to twelve words and no full stop. Give an act you can take now. Each costs something different. Omit predictions, arguments and judgements. For example, 'Run your fingers along the wall for a seam'.`,
    "Leave at least one requirements array empty. A gated choice shows how the trait sees the room. A veteran counts exits. A scholar counts intervals. Leave the trait name out of the option text. Use one or two uppercase words per trait or item in requirements and effects. Use nouns or adjectives. Record only what the act earns.",
    "Keep memoryDelta brief and factual. Leave open questions unsettled. Check the scene and options against these rules before returning a single JSON object. Omit optional fields when unused.",
    '{"title"?:string,"description":string,"options":[{"text":string,"requirements":string[],"effects":string[]}],"memoryDelta":{"facts":string[],"unresolvedThreads":string[],"resolvedThreads":string[],"tone"?:string,"flags":string[],"summarySnippet"?:string}}',
  ].join("\n");
}

function buildUserPrompt(input: ProviderGenerationInput) {
  return JSON.stringify(
    {
      systemPromptVersion: input.context.systemPromptVersion,
      storySlug: input.context.storySlug,
      act: input.context.act,
      hookKey: input.context.hookKey ?? null,
      currentDescription: input.context.currentDescription,
      selectedOptionText: input.context.selectedOptionText,
      selectedOptionEffects: input.context.selectedOptionEffects,
      sessionEffects: input.context.sessionEffects,
      memory: {
        rollingSummary: input.context.rollingSummary,
        facts: input.context.facts,
        unresolvedThreads: input.context.unresolvedThreads,
        resolvedThreads: input.context.resolvedThreads,
        tone: input.context.tone ?? null,
        flags: input.context.flags,
        recentTurns: input.context.recentTurns,
      },
      worldBible: input.context.worldBible ?? null,
      constraints: {
        optionCountMin: input.context.choiceCountMin,
        optionCountMax: input.context.choiceCountMax,
      },
    },
    null,
    2,
  );
}

type OpenAiRequest = {
  apiKey: string;
  model: string;
  temperature: number;
  maxOutputTokens: number;
  systemPrompt: string;
  userPrompt: string;
};

type Payload = Record<string, unknown>;

class OpenAiHttpError extends Error {
  constructor(
    readonly status: number,
    detail: string,
  ) {
    super(`OpenAI request failed (${status}): ${detail}`);
  }
}

// Another payload can fix a rejected parameter or an empty reply. It cannot fix
// a bad key, a spent quota or an outage.
function canTryNextPayload(error: unknown) {
  return (
    !(error instanceof OpenAiHttpError) ||
    error.status === 400 ||
    error.status === 404
  );
}

async function requestOpenAiJsonContent(request: OpenAiRequest) {
  const gpt5 = isGpt5Model(request.model);
  const args = gpt5
    ? { ...request, maxOutputTokens: Math.max(request.maxOutputTokens, 1800) }
    : request;
  const chat = { name: "chat", send: requestViaChatCompletions };
  const responses = { name: "responses", send: requestViaResponsesApi };

  const failures: string[] = [];
  for (const { name, send } of gpt5 ? [responses, chat] : [chat, responses]) {
    try {
      return await send(args);
    } catch (error) {
      if (!canTryNextPayload(error)) throw error;
      failures.push(`${name}=${errorMessage(error)}`);
    }
  }
  throw new Error(`OpenAI generation failed. ${failures.join(". ")}`);
}

async function firstContent(
  payloads: Payload[],
  request: (payload: Payload) => Promise<string>,
) {
  let lastError: unknown;
  for (const payload of payloads) {
    try {
      return await request(payload);
    } catch (error) {
      if (!canTryNextPayload(error)) throw error;
      lastError = error;
    }
  }
  throw lastError;
}

async function postOpenAi(url: string, apiKey: string, payload: Payload) {
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (response.ok) return response.json();

    const { status } = response;
    if (attempt === 0 && (status === 429 || status >= 500)) {
      await sleep(500);
      continue;
    }
    throw new OpenAiHttpError(status, (await response.text()).slice(0, 400));
  }
}

async function requestViaChatCompletions(args: OpenAiRequest) {
  const { maxOutputTokens } = args;
  const base = {
    model: args.model,
    messages: [
      { role: "system", content: args.systemPrompt },
      { role: "user", content: args.userPrompt },
    ],
  };
  const json = { response_format: { type: "json_object" } };

  const payloads: Payload[] = isGpt5Model(args.model)
    ? [
        { ...base, max_completion_tokens: maxOutputTokens, ...json },
        {
          ...base,
          max_completion_tokens: Math.max(maxOutputTokens * 2, 2400),
        },
      ]
    : [
        {
          ...base,
          temperature: args.temperature,
          max_completion_tokens: maxOutputTokens,
          ...json,
        },
        { ...base, max_completion_tokens: maxOutputTokens },
        { ...base, max_completion_tokens: maxOutputTokens, ...json },
        { ...base, max_tokens: maxOutputTokens },
        { ...base, max_tokens: maxOutputTokens, ...json },
        {
          ...base,
          max_completion_tokens: Math.max(maxOutputTokens * 2, 2200),
        },
      ];

  return firstContent(payloads, async (payload) => {
    const reply = await postOpenAi(
      OPENAI_CHAT_COMPLETIONS_URL,
      args.apiKey,
      payload,
    );
    const content = extractContentFromPayload(reply);
    if (!content) throw buildNoContentError("chat", reply);
    return content;
  });
}

async function requestViaResponsesApi(args: OpenAiRequest) {
  const base = {
    model: args.model,
    input: [
      {
        role: "system",
        content: [{ type: "input_text", text: args.systemPrompt }],
      },
      {
        role: "user",
        content: [{ type: "input_text", text: args.userPrompt }],
      },
    ],
    max_output_tokens: args.maxOutputTokens,
  };
  const json = { text: { format: { type: "json_object" } } };
  const { temperature } = args;

  const payloads: Payload[] = isGpt5Model(args.model)
    ? [
        { ...base, reasoning: { effort: "low" }, ...json },
        {
          ...base,
          reasoning: { effort: "low" },
          max_output_tokens: Math.max(args.maxOutputTokens * 2, 2400),
        },
      ]
    : [
        { ...base, temperature, ...json },
        { ...base, ...json },
        { ...base, temperature },
        base,
      ];

  return firstContent(payloads, async (payload) => {
    const reply = await resolvePossiblyIncompleteResponsePayload(
      args.apiKey,
      await postOpenAi(OPENAI_RESPONSES_URL, args.apiKey, payload),
    );
    const content = extractContentFromPayload(reply);
    if (!content) throw buildNoContentError("responses", reply);
    return content;
  });
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function extractContentFromPayload(payload: any): string {
  const directOutputText = payload?.output_text;
  if (typeof directOutputText === "string" && directOutputText.trim()) {
    return directOutputText;
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content === "string" && content.trim()) {
    return content;
  }

  const refusal = payload?.choices?.[0]?.message?.refusal;
  if (typeof refusal === "string" && refusal.trim()) {
    throw new Error(`OpenAI refusal: ${refusal.slice(0, 240)}`);
  }

  if (
    content &&
    typeof content === "object" &&
    typeof content.value === "string" &&
    content.value.trim()
  ) {
    return content.value;
  }

  if (Array.isArray(content)) {
    const textParts = content
      .map((part) => {
        if (typeof part === "string") {
          return part;
        }
        if (
          part &&
          typeof part.text === "object" &&
          typeof part.text?.value === "string"
        ) {
          return part.text.value;
        }
        if (part && typeof part.text === "string") {
          return part.text;
        }
        if (
          part &&
          typeof part.content === "object" &&
          typeof part.content?.text?.value === "string"
        ) {
          return part.content.text.value;
        }
        if (
          part &&
          typeof part.content === "object" &&
          typeof part.content?.text === "string"
        ) {
          return part.content.text;
        }
        return "";
      })
      .filter(Boolean);
    if (textParts.length > 0) {
      return textParts.join("\n");
    }
  }

  const responsesOutput = payload?.output;
  if (Array.isArray(responsesOutput)) {
    const textParts: string[] = [];
    for (const item of responsesOutput) {
      if (item?.type === "message" && Array.isArray(item?.content)) {
        for (const chunk of item.content) {
          if (typeof chunk?.text === "string" && chunk.text.trim()) {
            textParts.push(chunk.text.trim());
          } else if (
            typeof chunk?.text?.value === "string" &&
            chunk.text.value.trim()
          ) {
            textParts.push(chunk.text.value.trim());
          }
        }
      }
    }

    if (textParts.length > 0) {
      return textParts.join("\n");
    }
  }

  return "";
}

function buildNoContentError(apiKind: "chat" | "responses", payload: any) {
  const payloadObject = payload && typeof payload === "object" ? payload : {};
  const payloadKeys = Object.keys(payloadObject as Record<string, unknown>)
    .slice(0, 20)
    .join(",");
  const finishReason =
    payload?.choices?.[0]?.finish_reason ??
    payload?.status ??
    payload?.output?.[0]?.status ??
    "unknown";
  const choiceKeys = Object.keys(payload?.choices?.[0] ?? {})
    .slice(0, 20)
    .join(",");
  const messageKeys = Object.keys(payload?.choices?.[0]?.message ?? {})
    .slice(0, 20)
    .join(",");
  return new Error(
    `OpenAI ${apiKind} response did not contain usable text content (keys=${payloadKeys || "none"}, choiceKeys=${choiceKeys || "none"}, messageKeys=${messageKeys || "none"}, finish=${finishReason}, complete=${String(payload?.complete ?? "n/a")})`,
  );
}

async function resolvePossiblyIncompleteResponsePayload(
  apiKey: string,
  payload: any,
) {
  if (!shouldPollResponsesPayload(payload)) {
    return payload;
  }

  const responseId = payload?.id;
  if (typeof responseId !== "string" || responseId.trim().length === 0) {
    return payload;
  }

  let latest = payload;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await sleep(200 + attempt * 250);
    const response = await fetch(
      `${OPENAI_RESPONSES_URL}/${encodeURIComponent(responseId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
      },
    );

    if (!response.ok) {
      return latest;
    }

    latest = await response.json();
    if (!shouldPollResponsesPayload(latest)) {
      return latest;
    }
  }

  return latest;
}

function shouldPollResponsesPayload(payload: any) {
  const status = payload?.status;
  const complete = payload?.complete;
  return (
    typeof payload?.id === "string" &&
    ((typeof status === "string" &&
      !["completed", "failed", "cancelled", "incomplete"].includes(status)) ||
      complete === false)
  );
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function isGpt5Model(model: string) {
  return /^gpt-5/i.test(model);
}

function parseJsonLenient(content: string): unknown {
  const trimmed = content.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fencedMatch?.[1]) {
      try {
        return JSON.parse(fencedMatch[1].trim());
      } catch {
        // Continue to brace extraction.
      }
    }

    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      const objectSlice = trimmed.slice(firstBrace, lastBrace + 1);
      return JSON.parse(objectSlice);
    }

    throw new Error("OpenAI response could not be parsed as JSON");
  }
}

function normalizeGeneratedScene(
  raw: unknown,
  minChoices: number,
  maxChoices: number,
): GeneratedScenePayload {
  if (!isRecord(raw)) {
    throw new Error("Generated scene is not an object");
  }

  const title = typeof raw.title === "string" ? raw.title.trim() : undefined;
  const description =
    typeof raw.description === "string" ? raw.description.trim() : "";
  if (!description) {
    throw new Error("Generated scene is missing description");
  }

  if (!Array.isArray(raw.options)) {
    throw new Error("Generated scene options must be an array");
  }
  if (raw.options.length < minChoices || raw.options.length > maxChoices) {
    throw new Error(
      `Generated scene has ${raw.options.length} options, expected ${minChoices} to ${maxChoices}`,
    );
  }

  const options = raw.options.map((option, index) => {
    if (!isRecord(option)) {
      throw new Error(`Generated option ${index} is not an object`);
    }
    const text = typeof option.text === "string" ? option.text.trim() : "";
    if (!text) {
      throw new Error(`Generated option ${index} is missing text`);
    }

    return {
      text,
      requirements: asStringArray(option.requirements),
      effects: asStringArray(option.effects),
    };
  });

  // Keep one choice open to every player.
  ensureAtLeastOneUniversalOption(options);

  const memoryDelta = isRecord(raw.memoryDelta) ? raw.memoryDelta : {};

  return {
    title: title || undefined,
    description,
    options,
    memoryDelta: {
      facts: asStringArray(memoryDelta.facts),
      unresolvedThreads: asStringArray(memoryDelta.unresolvedThreads),
      resolvedThreads: asStringArray(memoryDelta.resolvedThreads),
      tone:
        typeof memoryDelta.tone === "string" && memoryDelta.tone.trim()
          ? memoryDelta.tone.trim()
          : undefined,
      flags: asStringArray(memoryDelta.flags),
      summarySnippet:
        typeof memoryDelta.summarySnippet === "string" &&
          memoryDelta.summarySnippet.trim()
          ? memoryDelta.summarySnippet.trim()
          : undefined,
    },
  };
}

function ensureAtLeastOneUniversalOption(
  options: Array<{ text: string; requirements: string[]; effects: string[] }>,
) {
  if (options.some((option) => option.requirements.length === 0)) {
    return;
  }

  if (options.length === 0) {
    options.push({
      text: "Wait for a sound",
      requirements: [],
      effects: [],
    });
    return;
  }

  let bestIndex = 0;
  for (let index = 1; index < options.length; index += 1) {
    if (options[index].requirements.length < options[bestIndex].requirements.length) {
      bestIndex = index;
    }
  }

  options[bestIndex] = {
    ...options[bestIndex],
    requirements: [],
  };
}

function asStringArray(input: unknown): string[] {
  if (!Array.isArray(input)) {
    return [];
  }
  return input
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean);
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null;
}
