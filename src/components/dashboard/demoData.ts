import type { TokenUsageEntry, Budget } from '@/stores/tokenStore';

// Seeded pseudo-random for deterministic demo data
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

interface ModelConfig {
  providerId: string;
  modelId: string;
  inputPrice: number;  // per 1M tokens
  outputPrice: number; // per 1M tokens
  avgInput: number;    // avg input tokens per request
  avgOutput: number;   // avg output tokens per request
  weight: number;      // relative usage frequency
}

const MODELS: ModelConfig[] = [
  { providerId: 'openai', modelId: 'gpt-4o', inputPrice: 2.5, outputPrice: 10, avgInput: 1800, avgOutput: 600, weight: 35 },
  { providerId: 'openai', modelId: 'gpt-4o-mini', inputPrice: 0.15, outputPrice: 0.6, avgInput: 1200, avgOutput: 400, weight: 20 },
  { providerId: 'anthropic', modelId: 'claude-sonnet-4-6', inputPrice: 3, outputPrice: 15, avgInput: 2200, avgOutput: 800, weight: 25 },
  { providerId: 'anthropic', modelId: 'claude-haiku-4-5', inputPrice: 0.8, outputPrice: 4, avgInput: 1000, avgOutput: 350, weight: 10 },
  { providerId: 'google', modelId: 'gemini-2.0-flash', inputPrice: 0.1, outputPrice: 0.4, avgInput: 1500, avgOutput: 500, weight: 10 },
];

const TOTAL_WEIGHT = MODELS.reduce((s, m) => s + m.weight, 0);

function pickModel(rand: () => number): ModelConfig {
  let r = rand() * TOTAL_WEIGHT;
  for (const m of MODELS) {
    r -= m.weight;
    if (r <= 0) return m;
  }
  return MODELS[0];
}

export function generateDemoData(): { usage: TokenUsageEntry[]; budgets: Budget[] } {
  const rand = seededRandom(42);
  const entries: TokenUsageEntry[] = [];
  const now = new Date();
  const startDate = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());

  // Generate daily usage for ~730 days
  const dayMs = 24 * 60 * 60 * 1000;
  const totalDays = Math.floor((now.getTime() - startDate.getTime()) / dayMs);

  for (let d = 0; d <= totalDays; d++) {
    const date = new Date(startDate.getTime() + d * dayMs);
    const dateStr = date.toISOString().slice(0, 10);
    const dayOfWeek = date.getDay();

    // Weekdays have more usage, weekends less
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const baseSessions = isWeekend ? 2 + Math.floor(rand() * 4) : 5 + Math.floor(rand() * 12);

    // Trend: usage grows over time (more recent = more usage)
    const ageFactor = 0.5 + 0.5 * (d / totalDays);
    const sessions = Math.max(1, Math.round(baseSessions * ageFactor));

    for (let s = 0; s < sessions; s++) {
      const model = pickModel(rand);

      // Vary token counts by ±50%
      const inputVariance = 0.5 + rand();
      const outputVariance = 0.5 + rand();
      const tokensInput = Math.round(model.avgInput * inputVariance);
      const tokensOutput = Math.round(model.avgOutput * outputVariance);

      const cost =
        (tokensInput / 1_000_000) * model.inputPrice +
        (tokensOutput / 1_000_000) * model.outputPrice;

      // Spread sessions across working hours (8-22)
      const hour = 8 + Math.floor(rand() * 14);
      const minute = Math.floor(rand() * 60);
      const ts = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute).getTime();

      entries.push({
        providerId: model.providerId,
        modelId: model.modelId,
        date: dateStr,
        timestamp: ts,
        tokensInput,
        tokensOutput,
        cost: Math.round(cost * 1_000_000) / 1_000_000, // round to 6 decimal places
      });
    }
  }

  const budgets: Budget[] = [
    { providerId: 'openai', monthlyLimit: 50, warningThreshold: 0.8, currentUsage: 32.5 },
    { providerId: 'anthropic', monthlyLimit: 40, warningThreshold: 0.8, currentUsage: 28.7 },
    { providerId: 'google', monthlyLimit: 10, warningThreshold: 0.8, currentUsage: 2.1 },
  ];

  return { usage: entries, budgets };
}
