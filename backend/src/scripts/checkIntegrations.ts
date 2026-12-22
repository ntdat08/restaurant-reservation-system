import "dotenv/config";
import { isIP } from "node:net";
import { geminiConfig, generateReply } from "../lib/gemini.js";
import { gatewayConfig } from "../lib/vnpay.js";
import { ApiError } from "../lib/http.js";

const choice = process.argv[2] || "all";
if (!["all", "gemini", "vnpay"].includes(choice)) {
  console.error("Usage: npm run check:integrations -- [gemini|vnpay]");
  process.exit(1);
}
async function check(name: string, work: () => Promise<void>) {
  try {
    await work();
  } catch (e) {
    console.error(name + ": FAIL — " + (e instanceof ApiError ? e.message : "Không thể kiểm tra cấu hình."));
    process.exitCode = 1;
  }
}
if (choice !== "vnpay") {
  await check("Gemini", async () => {
    const { model } = geminiConfig();
    await generateReply("Trả lời bằng tiếng Việt, một câu ngắn.", "Xin chào.");
    console.log("Gemini PASS: đã nhận phản hồi thực tế từ " + model);
  });
}
if (choice !== "gemini") {
  await check("VNPAY", async () => {
    gatewayConfig();
    if (!isIP(process.env.VNPAY_SERVER_IP?.trim() || ""))
      throw new ApiError(503, "VNPAY_SERVER_IP cần là IP máy chủ hợp lệ.");
    console.log("VNPAY CONFIG PASS: cấu hình có đủ định dạng cần thiết.");
    console.log("Chưa xác minh credentials/IPN/QueryDr/hoàn tiền. Cần thử giao dịch Sandbox trên ứng dụng.");
  });
}
