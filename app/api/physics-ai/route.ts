// AI 역할: 자연어 → 재료 목록 추출만 담당
// 물리 계산은 클라이언트(PhysicsSimulator.tsx)에서 전부 처리
//
// fallback 전략:
//   1차: Gemini 2.0 Flash — generateObject 사용 (에러 핸들링 확실하게)
//   2차: Groq llama-3.3-70b — generateText + JSON.parse 방식으로 별도 처리

import { getCachedData, saveToCache } from '@/lib/supabase/cache';
import { google } from '@ai-sdk/google';
import { groq } from '@ai-sdk/groq';
import { generateObject, generateText, convertToModelMessages } from 'ai'; // Output, streamText 제거
import { z } from 'zod';

export const maxDuration = 30;

// ─── 스키마 ────────────────────────────────────────────────
const outputSchema = z.object({
  floorMaterials: z
    .array(z.enum(['sponge', 'cotton', 'bubble_wrap', 'straw']))
    .describe('바닥에 깔거나 설치하는 완충 재료. 허용값: sponge(스펀지), cotton(솜/면), bubble_wrap(뽁뽁이/에어캡), straw(빨대)'),
  eggWrappings: z
    .array(z.enum(['sponge', 'cotton', 'bubble_wrap', 'straw']))
    .describe('달걀 자체를 감싸거나 보호하는 재료. 허용값 동일. 바닥 재료와 구분'),
  explanation: z
    .string()
    .describe('학생 설계의 물리적 특징을 1-2문장으로 설명. 충돌 시간과 힘의 관계를 언급. 성공/실패 여부 포함 금지'),
  scaffolding: z
    .string()
    .describe('설계 개선을 유도하는 소크라테스식 질문 1개'),
});

type ParsedOutput = z.infer<typeof outputSchema>;

const SYSTEM_PROMPT = `당신은 물리 실험 멘토입니다.

[핵심 역할]
사용자 입력에서 사용된 재료를 정확히 분류하여 추출하세요.
- floorMaterials: 바닥/받침대에 사용된 재료
- eggWrappings: 달걀을 직접 감싸는 재료
- 재료 이름은 반드시 허용된 값(sponge, cotton, bubble_wrap, straw)으로만 출력

[절대 하지 말 것]
- 물리 수치(힘, 시간, 충격량) 계산 — 클라이언트가 담당
- 성공/실패 판정 — 클라이언트가 담당
- 허용되지 않은 재료명 사용

[피드백 원칙]
- explanation: "[재료]가 충돌 시간을 늘려줍니다" 형태로 1-2문장
- scaffolding: "충격량이 동일할 때, 힘을 줄이려면 충돌 시간을 어떻게 해야 할까요?" 방식의 유도 질문 1개`;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    const lastUserMessage = messages[messages.length - 1]?.content || '';

    // ── 1. 캐시 확인 ──────────────────────────────────────
    const cached = await getCachedData(lastUserMessage);
    if (cached) {
      return buildObjectStreamResponse(cached);
    }

    // ── 2. Gemini 1차 시도 ───────
    try {
      const { object } = await generateObject({
        // 이전의 -latest 대신 가장 안정적인 기본 이름 사용
        model: google('gemini-1.5-flash'), 
        maxRetries: 0,
        messages: await convertToModelMessages(messages),
        schema: outputSchema,
        system: SYSTEM_PROMPT,
      });

      if (lastUserMessage) saveToCache(lastUserMessage, object).catch(() => {});
      
      return buildObjectStreamResponse(object);

    } catch (geminiErr: any) {
      console.warn('Gemini failed, switching to Groq...', geminiErr?.message);
    }

    // ── 3. Groq fallback — 여기도 generateObject 사용으로 변경! ──────
    // 수동 파싱(JSON.parse)을 제거하고 AI SDK에 스키마 강제를 맡깁니다.
    const { object: groqObject } = await generateObject({
      model: groq('llama-3.3-70b-versatile'),
      maxRetries: 0,
      schema: outputSchema,
      system: SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages),
    });

    if (lastUserMessage) saveToCache(lastUserMessage, groqObject).catch(() => {});

    return buildObjectStreamResponse(groqObject);

  } catch (error: any) {
    // 이제 여기서 잡히는 에러는 Groq마저 실패했을 때의 진짜 시스템 에러입니다.
    console.error('Critical System Error:', error);
    return new Response(
      JSON.stringify({ error: '시스템 점검 중입니다. 잠시 후 다시 시도해주세요.' }),
      { status: 500 }
    );
  }
}

// ─── 헬퍼: object를 AI SDK UIMessageStream 형식으로 직렬화 ──
function buildObjectStreamResponse(object: ParsedOutput): Response {
  const parts = [
    { type: 'text',   text: object.explanation },
    { type: 'object', object },
  ];

  return new Response(`2:${JSON.stringify(parts)}\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'x-vercel-ai-data-stream': 'v1',
    },
  });
}