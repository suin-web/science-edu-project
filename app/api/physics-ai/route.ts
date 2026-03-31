// route.ts
// 역할: 학생 자유 텍스트 → 재료·수량·두께 파싱 + 라운드 맥락 반영 피드백
// 물리 계산(Δt, F, 성공여부)은 클라이언트에서 전담
//
// Gemini 무료: 분당 15회, 일 1500회 → 30명 학급에서 각 50회 시도 가능

import { google } from '@ai-sdk/google';
import { streamText, convertToModelMessages, Output } from 'ai';
import { z } from 'zod';

export const maxDuration = 30;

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
    .describe([
      '2문장 이내. 한국어. 친근한 말투.',
      '규칙:',
      '1. 성공/실패 판정 절대 금지 (클라이언트가 계산)',
      '2. 이번 라운드의 달걀 무게·낙하 높이 변화가 충격량에 어떤 영향을 주는지 언급',
      '3. 학생이 선택한 재료가 충돌 시간에 미칠 영향만 설명',
    ].join(' ')),
});

const SYSTEM = `당신은 물리 실험실 멘토입니다.

[역할]
학생이 달걀 낙하 보호 장치를 자유롭게 설계합니다.
텍스트에서 재료와 수량/두께를 정확히 추출하고, 라운드 맥락에 맞는 피드백을 제공하세요.

[재료 추출 규칙]
- sponge: 스펀지, 스폰지
- foam: 폼, 에어폼, 폼패드
- cotton: 솜, 면, 탈지면, 코튼
- bubble_wrap: 뽁뽁이, 에어캡, 에어팩, 버블랩
- straw: 빨대, 짚, 스트로
- cardboard: 골판지, 박스지, 종이박스, 마분지
- other: 그 외 재료
- quantity: 개수/겹 명시 없으면 1
- thicknessCm: cm 명시 없으면 1.0 / "많이·두껍게"→3.0 / "조금·얇게"→0.5
- location: "바닥에/놓다/깔다"→floor / "감싸다/덮다/포장"→wrap / 불명확→floor

[피드백 규칙]
- 성공/실패 절대 판정하지 말 것
- 이번 라운드 조건(무게·높이) 변화가 충격량에 미치는 영향 언급
- 선택 재료의 물리적 역할(충돌 시간 증가)만 설명
- 2문장 이내`;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    const result = streamText({
      model: google('gemini-2.0-flash'),
      maxRetries: 0,
      messages: await convertToModelMessages(messages),
      output: Output.object({ schema: outputSchema }),
      system: SYSTEM,
    });

    return result.toUIMessageStreamResponse();

  } catch (error: any) {
    const isQuota = error?.statusCode === 429;
    return new Response(
      JSON.stringify({
        error: isQuota
          ? 'API 호출 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.'
          : '분석 중 오류가 발생했습니다. 다시 시도해 주세요.',
      }),
      { status: isQuota ? 429 : 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
