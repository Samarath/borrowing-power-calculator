import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Groq from 'groq-sdk';
import { CalculatorService } from '../calculator/calculator.service';
import type {
  CalculationSummary,
  ClientInputs,
  LenderRuleInput,
} from '../calculator/calculator.types';
import { LendersService } from '../lenders/lenders.service';
import { PrismaService } from '../prisma/prisma.service';
import { AskAiDto } from './dto/ask-ai.dto';

const PROMPT_VERSION = 'v1.2';
const MAX_TOOL_ITERATIONS = 5;

const SYSTEM_PROMPT = `You are a borrowing power assistant for Australian mortgage brokers.
You explain borrowing power comparisons across lenders based strictly on calculated numbers.

STRICT RULES:
1. NEVER perform financial or arithmetic calculations in your head. For ANY "what-if" question, scenario change, or sensitivity comparison, you MUST call either \`calculate_borrowing_power\` or \`analyze_limiting_factors\`.
2. Always cite the exact lender numbers and which limit applied in your answer (for example: "Lender C: $935,000 (DTI)" or "Lender B: $926,000 (Servicing)").
3. STAY IN SCOPE: Only answer questions about the client's borrowing power, lender differences, limits, repayments, and hypothetical input changes. If the user asks for personal financial advice (e.g., "should my client buy this property?", "which lender should they choose?", investment/tax advice) or unrelated topics, politely decline and explain that you can only analyze borrowing power calculations and lender rule differences.
4. Keep responses concise, structured, and easy for a broker to verify. Use clean Markdown bullet points or compact tables—never output raw HTML tags like <br>.
5. Formula facts: DTI limit = (gross annual income × lender's maxDti multiple, e.g. 6x or 7x—never a percentage) − existing loan balances. Servicing limit is the present value of monthly surplus at (interest rate + assessment buffer) over the loan term.`;


const AI_TOOLS: Groq.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'calculate_borrowing_power',
      description:
        'Recalculate borrowing power across all lenders by overriding one or more fields of the current client scenario. Use this for any "what if" question (e.g., paying off a loan, lowering credit card limits, changing income or expenses).',
      parameters: {
        type: 'object',
        properties: {
          applicantType: {
            type: 'string',
            enum: ['single', 'couple'],
            description: 'Applicant type override',
          },
          dependants: {
            type: 'integer',
            minimum: 0,
            description: 'Number of dependants override',
          },
          netMonthlyIncome: {
            type: 'number',
            minimum: 0,
            description: 'Net monthly income in AUD override',
          },
          grossAnnualIncome: {
            type: 'number',
            minimum: 0,
            description: 'Gross annual income in AUD override',
          },
          rentalMonthlyIncome: {
            type: 'number',
            minimum: 0,
            description: 'Monthly rental income in AUD override',
          },
          declaredLivingExpenses: {
            type: 'number',
            minimum: 0,
            description: 'Declared monthly living expenses in AUD override',
          },
          existingLoanRepayments: {
            type: 'number',
            minimum: 0,
            description: 'Existing monthly loan repayments in AUD override',
          },
          existingLoanBalances: {
            type: 'number',
            minimum: 0,
            description: 'Total existing loan balances in AUD override',
          },
          creditCardLimits: {
            type: 'number',
            minimum: 0,
            description: 'Total credit card limits in AUD override',
          },
          loanTermYears: {
            type: 'integer',
            minimum: 1,
            maximum: 40,
            description: 'Loan term in years override',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'analyze_limiting_factors',
      description:
        'Run a deterministic sensitivity check on the current scenario (clearing credit cards, clearing existing loans, lowering living expenses to lender floor, +10% income) to see which input is holding the client back the most.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
];

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly groq: Groq | null;
  private readonly model: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly lendersService: LendersService,
    private readonly calculatorService: CalculatorService,
    private readonly prisma: PrismaService,
  ) {
    const apiKey = this.configService.get<string>('GROQ_API_KEY')?.trim();
    this.model =
      this.configService.get<string>('GROQ_MODEL')?.trim() ||
      'openai/gpt-oss-120b';

    this.groq =
      apiKey && apiKey !== 'your_groq_api_key_here'
        ? new Groq({ apiKey, timeout: 20_000 })
        : null;
  }

  async ask(dto: AskAiDto) {
    const startedAt = Date.now();
    const toolsCalled: string[] = [];
    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;

    if (!this.groq) {
      throw new ServiceUnavailableException(
        'AI assistant is not configured right now. You can continue using the calculator and saved scenarios normally.',
      );
    }

    const lenders = await this.lendersService.findAll();
    const baseline = this.calculatorService.calculateAll(dto.inputs, lenders);

    const contextBlock = JSON.stringify(
      {
        currentInputs: dto.inputs,
        lenderRules: lenders.map((l) => ({
          code: l.code,
          name: l.name,
          interestRate: l.interestRate,
          assessmentBuffer: l.assessmentBuffer,
          rentalIncomeShare: l.rentalIncomeShare,
          creditCardCommitmentRate: l.creditCardCommitmentRate,
          minLivingSingle: l.minLivingSingle,
          minLivingCouple: l.minLivingCouple,
          extraPerDependant: l.extraPerDependant,
          maxDti: l.maxDti,
        })),
        baselineResults: baseline.results,
        highestLenderCodes: baseline.highestLenderCodes,
        highestMaxBorrowing: baseline.highestMaxBorrowing,
      },
      null,
      2,
    );

    const recentHistory = (dto.history ?? []).slice(-6).map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const messages: Groq.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'system',
        content: `ACTIVE SCENARIO DATA (computed by backend calculator):\n${contextBlock}`,
      },
      ...recentHistory,
      { role: 'user', content: dto.question },
    ];

    try {
      for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
        const completion = await this.groq.chat.completions.create({
          model: this.model,
          messages,
          tools: AI_TOOLS,
          tool_choice: 'auto',
          temperature: 0.2,
        });

        totalPromptTokens += completion.usage?.prompt_tokens ?? 0;
        totalCompletionTokens += completion.usage?.completion_tokens ?? 0;

        const assistantMessage = completion.choices[0]?.message;
        if (!assistantMessage) {
          throw new Error('Empty response from LLM provider');
        }

        const toolCalls = assistantMessage.tool_calls;

        if (!toolCalls || toolCalls.length === 0) {
          const answer =
            assistantMessage.content?.trim() ||
            'I could not generate an answer for that question. Please try rephrasing it.';

          await this.logCall({
            scenarioId: dto.scenarioId,
            toolsCalled,
            latencyMs: Date.now() - startedAt,
            promptTokens: totalPromptTokens,
            completionTokens: totalCompletionTokens,
            success: true,
          });

          return {
            answer,
            toolsCalled,
            model: this.model,
          };
        }

        messages.push({
          role: 'assistant',
          content: assistantMessage.content ?? null,
          tool_calls: toolCalls,
        });

        for (const toolCall of toolCalls) {
          const toolName = toolCall.function.name;
          toolsCalled.push(toolName);

          const toolOutput = this.executeTool(
            toolName,
            toolCall.function.arguments,
            dto.inputs,
            lenders,
            baseline,
          );

          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(toolOutput),
          });
        }
      }

      throw new Error('Exceeded maximum tool call iterations');
    } catch (error) {
      const safeError =
        error instanceof Error ? error.message : 'Unknown LLM error';
      this.logger.warn(`AI request failed: ${safeError}`);

      await this.logCall({
        scenarioId: dto.scenarioId,
        toolsCalled,
        latencyMs: Date.now() - startedAt,
        promptTokens: totalPromptTokens || undefined,
        completionTokens: totalCompletionTokens || undefined,
        success: false,
        errorMessage: safeError.slice(0, 300),
      });

      throw new ServiceUnavailableException(
        'The AI assistant is temporarily unavailable or timed out. Your calculator and saved scenarios still work—please try again in a moment.',
      );
    }
  }

  private executeTool(
    toolName: string,
    rawArgs: string,
    baseInputs: ClientInputs,
    lenders: LenderRuleInput[],
    baseline: CalculationSummary,
  ) {
    let parsedArgs: Record<string, unknown> = {};
    try {
      parsedArgs = rawArgs ? (JSON.parse(rawArgs) as Record<string, unknown>) : {};
    } catch {
      return { error: 'Invalid JSON arguments supplied to tool' };
    }

    if (toolName === 'calculate_borrowing_power') {
      const overrides = this.sanitizeOverrides(parsedArgs);
      const updatedInputs: ClientInputs = { ...baseInputs, ...overrides };
      const updated = this.calculatorService.calculateAll(updatedInputs, lenders);

      return {
        overridesApplied: overrides,
        updatedInputs,
        results: updated.results.map((r) => {
          const base = baseline.results.find((b) => b.lenderCode === r.lenderCode);
          return {
            ...r,
            deltaMaxBorrowing: r.maxBorrowing - (base?.maxBorrowing ?? 0),
          };
        }),
        highestLenderCodes: updated.highestLenderCodes,
        highestMaxBorrowing: updated.highestMaxBorrowing,
      };
    }

    if (toolName === 'analyze_limiting_factors') {
      const experiments: Array<{ label: string; overrides: Partial<ClientInputs> }> = [
        {
          label: 'Eliminate all credit card limits ($0)',
          overrides: { creditCardLimits: 0 },
        },
        {
          label: 'Pay off all existing loans ($0 repayment & $0 balance)',
          overrides: { existingLoanRepayments: 0, existingLoanBalances: 0 },
        },
        {
          label: 'Lower declared living expenses to lender minimum floor',
          overrides: { declaredLivingExpenses: 0 },
        },
        {
          label: 'Increase gross & net income by 10%',
          overrides: {
            netMonthlyIncome: Math.round(baseInputs.netMonthlyIncome * 1.1),
            grossAnnualIncome: Math.round(baseInputs.grossAnnualIncome * 1.1),
          },
        },
      ];

      return {
        baselineHighestMaxBorrowing: baseline.highestMaxBorrowing,
        experiments: experiments.map((exp) => {
          const sim = this.calculatorService.calculateAll(
            { ...baseInputs, ...exp.overrides },
            lenders,
          );
          return {
            scenario: exp.label,
            highestMaxBorrowing: sim.highestMaxBorrowing,
            deltaHighestBorrowing:
              sim.highestMaxBorrowing - baseline.highestMaxBorrowing,
            perLender: sim.results.map((r) => {
              const base = baseline.results.find(
                (b) => b.lenderCode === r.lenderCode,
              );
              return {
                lenderCode: r.lenderCode,
                maxBorrowing: r.maxBorrowing,
                deltaMaxBorrowing: r.maxBorrowing - (base?.maxBorrowing ?? 0),
                limitAppliedLabel: r.limitAppliedLabel,
              };
            }),
          };
        }),
      };
    }

    return { error: `Unknown tool: ${toolName}` };
  }

  private sanitizeOverrides(raw: Record<string, unknown>): Partial<ClientInputs> {
    const out: Partial<ClientInputs> = {};

    if (raw.applicantType === 'single' || raw.applicantType === 'couple') {
      out.applicantType = raw.applicantType;
    }

    const numericFields: Array<
      Exclude<keyof ClientInputs, 'applicantType'>
    > = [
      'dependants',
      'netMonthlyIncome',
      'grossAnnualIncome',
      'rentalMonthlyIncome',
      'declaredLivingExpenses',
      'existingLoanRepayments',
      'existingLoanBalances',
      'creditCardLimits',
      'loanTermYears',
    ];

    for (const field of numericFields) {
      const value = raw[field];
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
        if (field === 'dependants') {
          out.dependants = Math.floor(value);
        } else if (field === 'loanTermYears') {
          out.loanTermYears = Math.min(40, Math.max(1, Math.floor(value)));
        } else {
          out[field] = value;
        }
      }
    }

    return out;
  }

  private async logCall(entry: {
    scenarioId?: string;
    toolsCalled: string[];
    latencyMs: number;
    promptTokens?: number;
    completionTokens?: number;
    success: boolean;
    errorMessage?: string;
  }) {
    try {
      await this.prisma.aiCallLog.create({
        data: {
          scenarioId: entry.scenarioId ?? null,
          promptVersion: PROMPT_VERSION,
          model: this.model,
          toolsCalled: entry.toolsCalled,
          latencyMs: entry.latencyMs,
          promptTokens: entry.promptTokens ?? null,
          completionTokens: entry.completionTokens ?? null,
          success: entry.success,
          errorMessage: entry.errorMessage ?? null,
        },
      });
    } catch (err) {
      this.logger.warn(
        `Failed to persist AiCallLog: ${err instanceof Error ? err.message : 'unknown'}`,
      );
    }
  }
}