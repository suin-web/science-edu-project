import { google } from '@ai-sdk/google';
import { streamText, convertToModelMessages } from 'ai';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    // v6 규격: 반드시 await를 붙여 메시지를 변환합니다.
    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      // [핵심 수정] 리스트에서 확인된 정확한 모델 ID를 사용합니다.
      model: google('gemini-2.5-flash'), 
      messages: modelMessages,
      system: `당신은 물리 선생님입니다. 
      사용자의 설계를 분석해 달걀 생존 여부(success), 충돌 시간(dt), 최대 충격력(force)을 계산하세요.
      반드시 마지막에 아래 JSON 형식만 포함하세요:
      \`\`\`json
      { "dt": 0.05, "force": 15.2, "success": false }
      \`\`\``,
    });

    // v6 규격: UI 전용 응답 함수를 반환합니다.
    return result.toUIMessageStreamResponse();
    
  } catch (error: any) {
    console.error("서버 에러 상세 로그:", error);
    return new Response(JSON.stringify({ error: error.message }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}