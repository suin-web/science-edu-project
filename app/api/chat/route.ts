//AI: 언어 해석 -> 정제된 데이터로 변환

import { getCachedData, saveToCache } from '@/lib/supabase/cache';
import { google } from '@ai-sdk/google';
import { groq } from '@ai-sdk/groq';
import { streamText, convertToModelMessages, Output } from 'ai';
import { z } from 'zod';

export const maxDuration = 30;

function getAIProvider(attempt: number) {
  return attempt === 0 
    ? google('gemini-2.0-flash') 
    : groq('llama-3.3-70b-versatile');
}

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    const lastUserMessage = messages[messages.length - 1]?.content || "";

    // 2. 캐시 확인
    const cached = await getCachedData(lastUserMessage);

    if (cached) {
      // 🛠️ [빨간 줄 해결] 캐시된 데이터를 AI SDK 스트림 규격으로 변환해서 보냅니다.
      return new Response(`o:${JSON.stringify(cached)}\n`, {
        headers: { 
          'Content-Type': 'text/plain; charset=utf-8',
          'x-vercel-ai-data-stream': 'v1' 
        },
      });
    }
    
    const executeAI = async (attempt = 0): Promise<any> => {
      try {
        const result = streamText({
          model: getAIProvider(attempt),
          maxRetries: 0,
          toolChoice: 'required',
          messages: await convertToModelMessages(messages),
          output: Output.object({
            schema: z.object({
              floorMaterials: z.array(z.string()).describe("바닥에 설치한 재료 (예: sponge, cotton)"),
              eggWrappings: z.array(z.string()).describe("계란 자체를 감싸거나 보호하는 재료 (예: bubble_wrap, straw)"),
              explanation: z.string().describe("현재 설계의 물리적 특징에 대한 격려와 설명"),
              scaffolding: z.string().describe("실패 시 학생이 시간을 늘려야 함을 깨닫게 하는 유도 질문")
            })
          }),
          system: `당신은 SCIIT 물리 실험실의 멘토입니다. 반드시 JSON 객체 형식으로만 응답하세요.
          사용자의 입력에서 재료(straw, sponge, bubble_wrap, cotton)만 정확히 추출하세요. 
          [전제 조건]
          1. 낙하 높이는 2m로 고정되어 있습니다.
          2. 학생들에게 '충격량은 면적으로 나타나며 높이가 같으면 면적도 같다'는 점을 인지시켜야 합니다.
          3. 실패 시 '힘을 줄이기 위해 시간을 어떻게 조절해야 할까?'라는 방향으로 힌트를 주세요.`,
        });

        result.output.then((object) => {
          if (object && lastUserMessage) {
            saveToCache(lastUserMessage, object);
          }
        });

        return result;
      } catch (err) {
        // 메인 모델(Gemini) 실패 시 1회에 한해 예비 모델(Groq)로 재시도
        if (attempt === 0) {
          console.warn("Main AI failed, switching to Fallback...");
          return executeAI(1);
        }
        throw err;
      }
    };

    const finalResult = await executeAI();
    return finalResult.toUIMessageStreamResponse();
 
  } catch (error: any) {
    console.error("Critical System Error:", error);
    return new Response(JSON.stringify({ 
      error: "시스템 점검 중입니다. 잠시 후 다시 시도해주세요." 
    }), { status: 500 });
  }
}