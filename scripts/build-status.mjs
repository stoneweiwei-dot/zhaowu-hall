// 備援排程：用與 Pages worker 相同的 compute() 產生 status.json（有 GITHUB_TOKEN，不吃匿名限流）。只讀。
import { writeFileSync } from "node:fs";
import { compute } from "../site/_worker.js";
const { out } = await compute({ token: process.env.GITHUB_TOKEN });
out.source = "cron";
writeFileSync("status.json", JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out, null, 2));
