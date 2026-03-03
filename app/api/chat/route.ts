// route.ts
import { google } from '@ai-sdk/google';
import { streamText, convertToModelMessages, Output } from 'ai';
import { z } from 'zod';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      model: google('gemini-2.0-flash'), // 리스트에서 확인한 최신 모델
      messages: modelMessages,
      output: Output.object({
        schema: z.object({
          explanation: z.string().describe("물리적 원리에 대한 선생님의 상세한 설명"),
          dt: z.number().describe("계산된 충돌 시간 (s)"),
          force: z.number().describe("계산된 최대 충격력 (N)"),
          success: z.boolean().describe("달걀 생존 여부"),
          // [2단계 핵심] 학생에게 던질 힌트나 질문
          scaffolding: z.string().describe("학생이 다음 설계를 보완할 수 있도록 돕는 유도 질문이나 물리적 힌트")
        })
      }),
      system: `당신은 SCIIT 물리 실험실의 멘토입니다. 
      사용자의 설계를 분석할 때 다음 물리 법칙을 엄격히 적용하세요:
      1. 충격량-운동량 정리: $I = F \cdot \Delta t = m \cdot \Delta v$
      2. 달걀 질량: 0.05kg, 파손 한계: 30N
      반드시 모든 필드를 채운 객체로 응답하세요.
      
      [응답 가이드라인]
      - 결과가 '실패'라면: 충격력을 줄이기 위해 충돌 시간($\Delta t$)을 어떻게 늘릴 수 있을지 질문하세요.
      - 결과가 '성공'이라면: 더 높은 곳에서 떨어뜨리거나, 재료를 아껴서 경제적인 설계를 하도록 도전 과제를 제시하세요.
      - 전문적인 물리 용어(관성, 운동량, 충격량)를 자연스럽게 사용하세요.`,
    });

    return result.toUIMessageStreamResponse();
  } catch (error: any) {
    console.error("서버 에러:", error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}