// route.ts
// ============================================================
// 역할: 학생 자유 텍스트 → 재료·수량·두께 파싱 + 멘토 피드백
// 물리 계산(Δt, F, 성공여부)은 PhysicsSimulator.tsx 클라이언트 전담
//
// API: Groq llama-3.3-70b-versatile
//   - 무료 한도: 분 30회, 일 14,400회
//   - 교실 30명 × 라운드 4개 × 시도 10회 = 1,200회/수업 → 충분
//
// Groq는 Output.object() 스트리밍 미지원
//   → generateText + JSON.parse 후 AI SDK UIMessageStream 형식으로 직렬화
// ============================================================

import { groq } from '@ai-sdk/groq';
import { generateText, convertToModelMessages } from 'ai';
import { z } from 'zod';

export const maxDuration = 30;

// ── 파싱 스키마 ────────────────────────────────────────────────────
const outputSchema = z.object({
  materials: z.array(z.object({
    type: z.enum(['sponge', 'foam', 'cotton', 'bubble_wrap', 'straw', 'cardboard', 'other'])
      .describe('재료 종류'),
    quantity: z.number().min(1).max(50)
      .describe('개수 또는 겹수. 명시 없으면 1'),
    thicknessCm: z.number().min(0.1).max(30)
      .describe('두께(cm). 명시 없으면 1.0. "두껍게"=3.0, "얇게"=0.5'),
    location: z.enum(['floor', 'wrap', 'both'])
      .describe('floor=바닥에 깔기, wrap=달걀 감싸기, both=둘 다'),
  })),
  mentorComment: z.string()
    .describe('2문장 이내. 한국어. 친근한 말투. 성공/실패 판정 절대 금지. 재료의 물리적 역할과 라운드 충격량 변화만 언급.'),
});

type ParsedOutput = z.infer<typeof outputSchema>;

const SYSTEM = `당신은 물리 실험실 멘토입니다.
반드시 아래 제시된 JSON 형식과 영문 키(key)를 정확히 지켜서 출력하세요. 마크다운 코드블록(\`\`\`) 없이 순수 JSON만 출력해야 합니다.

[필수 JSON 구조]
{
  "materials": [
    {
      "type": "sponge" | "foam" | "cotton" | "bubble_wrap" | "straw" | "cardboard" | "other",
      "quantity": 숫자 (개수 또는 겹수, 기본 1),
      "thicknessCm": 숫자 (두께 cm 단위, 기본 1.0),
      "location": "floor" | "wrap" | "both"
    }
  ],
  "mentorComment": "피드백을 2문장 이내로 작성하세요. (성공/실패 판정 절대 금지)"
}

[재료 추출 규칙]
- sponge: 스펀지, 스폰지
- foam: 폼, 에어폼, 폼패드
- cotton: 솜, 면, 탈지면, 코튼
- bubble_wrap: 뽁뽁이, 에어캡, 에어팩, 버블랩
- straw: 빨대, 짚
- cardboard: 골판지, 박스지, 종이박스, 마분지
- other: 위에 없는 재료
- quantity: 개수/겹 명시 없으면 1
- thicknessCm: cm 명시 없으면 1.0 / "많이·두껍게"→3.0 / "조금·얇게"→0.5
- location: "바닥·깔다·놓다"→floor / "감싸다·덮다·포장"→wrap / 불명확→floor

[피드백 규칙]
- 성공/실패 절대 판정 금지 (클라이언트가 계산)
- 이번 라운드 조건 변화(높이·무게)가 충격량에 미치는 영향 1문장
- 선택 재료가 충돌 시간에 미칠 물리적 영향 1문장
- 총 2문장 이내, 친근한 말투`;

// ── AI SDK UIMessageStream 형식으로 직렬화 ─────────────────────────
// PhysicsSimulator에서 parts.find(p => p.type === 'object') 로 수신
function buildStreamResponse(object: ParsedOutput): Response {
  return new Response(`0:${JSON.stringify(object)}\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'x-vercel-ai-data-stream': 'v1',
    },
  });
}

// ── JSON 추출 헬퍼 ─────────────────────────────────────────────────
// Groq가 반환할 수 있는 다양한 형식을 방어적으로 처리
//   1. 순수 JSON 객체
//   2. ```json ... ``` 코드블록
//   3. 응답 텍스트 중간에 JSON이 섞인 경우
function extractJson(raw: string): unknown {
  // 1차: 마크다운 코드블록 제거 후 파싱
  const stripped = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  try { return JSON.parse(stripped); } catch { /* continue */ }

  // 2차: 텍스트에서 첫 번째 { ... } 블록 추출
  const match = stripped.match(/\{[\s\S]*\}/);
  if (match) {
    try { return JSON.parse(match[0]); } catch { /* continue */ }
  }

  throw new Error(`JSON 추출 실패. 원문: ${raw.slice(0, 200)}`);
}

// ── 스키마 관대한 파싱 ─────────────────────────────────────────────
// Groq가 필드를 누락하거나 타입이 약간 다를 때 기본값으로 보정
function safeParse(raw: unknown): ParsedOutput {
  const strict = outputSchema.safeParse(raw);
  if (strict.success) return strict.data;

  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as any;

  // 한국어 키(재료, 피드백)가 넘어오거나 배열 대신 객체로 온 경우를 방어
  let rawMaterials = obj.materials || obj.재료 || [];
  if (!Array.isArray(rawMaterials) && typeof rawMaterials === 'object') {
    rawMaterials = Object.entries(rawMaterials).map(([key, val]: any) => ({
      type: key,
      ...val
    }));
  }

  const materials = Array.isArray(rawMaterials)
    ? rawMaterials.map((m: any) => ({
        type: ['sponge','foam','cotton','bubble_wrap','straw','cardboard'].includes(m?.type) ? m.type : 'other',
        quantity: typeof m?.quantity === 'number' && m.quantity >= 1 ? Math.min(m.quantity, 50) : 1,
        thicknessCm: typeof m?.thicknessCm === 'number' && m.thicknessCm > 0 ? Math.min(m.thicknessCm, 30) : 1.0,
        location: ['floor','wrap','both'].includes(m?.location) ? m.location : 'floor',
      }))
    : [];

  const mentorComment = obj.mentorComment || obj.피드백 || '재료를 분석했습니다. 결과를 확인해 보세요.';

  return { materials, mentorComment: String(mentorComment).trim() };
}

// ── 메인 핸들러 ────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    const converted    = await convertToModelMessages(messages);

    const result = await generateText({
      model: groq('llama-3.3-70b-versatile'),
      maxRetries: 1,
      system: SYSTEM,
      messages: converted,
    });

    // 실제 응답 텍스트 로깅 (디버깅용)
    console.log('[Groq raw]', result.text.slice(0, 300));

    const jsonRaw = extractJson(result.text);
    const parsed  = safeParse(jsonRaw);

    return buildStreamResponse(parsed);

  } catch (err: any) {
    // API 호출 자체 실패 (네트워크, 인증, 한도 등)
    const status = err?.statusCode ?? 500;
    console.error('[Physics AI Error]', status, err?.message ?? err);

    const message =
      status === 429 ? '분당 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.' :
      status === 401 ? 'API 키를 확인해 주세요.' :
      status === 400 ? '입력을 인식하지 못했습니다. 다시 입력해 주세요.' :
                       '분석 중 오류가 발생했습니다. 다시 시도해 주세요.';

    return new Response(JSON.stringify({ error: message }), {
      status: status >= 400 && status < 600 ? status : 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}