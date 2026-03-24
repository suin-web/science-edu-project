//AI: 언어 해석 -> 정제된 데이터로 변환

import { google } from '@ai-sdk/google';
import { streamText, convertToModelMessages, Output } from 'ai';
import { z } from 'zod';

type SimpleMessage = {
  role: 'user' | 'assistant' | 'system';
  content: string;
};

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages }: { messages: SimpleMessage[] } = await req.json();
    
    const result = streamText({
      model: google('gemini-2.0-flash'),
      messages: await convertToModelMessages(messages as any),
      output: Output.object({
        schema: z.object({
          floorMaterials: z.array(z.string()).describe("바닥에 설치한 재료 (예: sponge, cotton)"),
          eggWrappings: z.array(z.string()).describe("계란 자체를 감싸거나 보호하는 재료 (예: bubble_wrap, straw)"),
          explanation: z.string().describe("현재 설계의 물리적 특징에 대한 격려와 설명"),
          scaffolding: z.string().describe("실패 시 학생이 시간을 늘려야 함을 깨닫게 하는 유도 질문")
        })
      }),
      system: `당신은 SCIIT 물리 실험실의 멘토입니다. 
      사용자의 입력에서 재료(straw, sponge, bubble_wrap, cotton)만 정확히 추출하세요. 
      [전제 조건]
      1. 낙하 높이는 2m로 고정되어 있습니다.
      2. 학생들에게 '충격량은 면적으로 나타나며 높이가 같으면 면적도 같다'는 점을 인지시켜야 합니다.
      3. 실패 시 '힘을 줄이기 위해 시간을 어떻게 조절해야 할까?'라는 방향으로 힌트를 주세요.`,
    });

    return result.toUIMessageStreamResponse(); 
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}