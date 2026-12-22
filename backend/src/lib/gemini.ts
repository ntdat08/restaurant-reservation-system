import { ApiError } from "./http.js";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export type ChatTurn = { question: string; reply: string };

export function geminiConfig() {
  const key = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  if (!key) throw new ApiError(503, "Chatbot chưa được cấu hình. Vui lòng liên hệ quản trị viên.");
  if (!/^gemini-[a-z0-9.-]+$/i.test(model))
    throw new ApiError(503, "Model Gemini không hợp lệ. Vui lòng liên hệ quản trị viên.");
  return { key, model };
}

export async function generateReply(
  instruction: string,
  message: string,
  history: ChatTurn[] = [],
  request: typeof fetch = fetch,
) {
  const { key, model } = geminiConfig();
  let response: Response;
  try {
    response = await request(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instruction }] },
          contents: [
            ...history.flatMap((h) => [
              { role: "user", parts: [{ text: h.question }] },
              { role: "model", parts: [{ text: h.reply }] },
            ]),
            { role: "user", parts: [{ text: message }] },
          ],
          generationConfig: { maxOutputTokens: 2048 },
          // No tools, function declarations, credentials or private DB data.
        }),
      },
    );
  } catch {
    throw new ApiError(502, "Không kết nối được Gemini hoặc hết thời gian chờ. Vui lòng thử lại.");
  }
  if (response.status === 429)
    throw new ApiError(429, "Gemini đã đạt giới hạn sử dụng. Vui lòng thử lại sau.");
  if ([400, 401, 403, 404].includes(response.status))
    throw new ApiError(503, "Gemini chưa sẵn sàng. Quản trị viên cần kiểm tra API key, model và quyền truy cập.");
  if (!response.ok)
    throw new ApiError(502, "Gemini tạm thời không khả dụng. Vui lòng thử lại sau.");
  const result = await response.json().catch(() => null) as {
    candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  } | null;
  const candidate = result?.candidates?.[0];
  if (!candidate || !["STOP", "MAX_TOKENS"].includes(candidate.finishReason ?? "STOP"))
    throw new ApiError(502, "Gemini không thể trả lời câu hỏi này. Hãy thử diễn đạt lại.");
  const reply = candidate.content?.parts?.filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text).join("").trim();
  if (!reply) throw new ApiError(502, "Gemini chưa trả lời được. Hãy thử câu hỏi khác.");
  return reply.slice(0, 8000);
}
