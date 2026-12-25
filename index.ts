import "dotenv/config";
import express from "express";
import cors from "cors";
import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs/promises";
import path from "node:path";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const apiKey = process.env.ANTHROPIC_API_KEY;
if (!apiKey) console.warn("ANTHROPIC_API_KEY is not set.");
const client = apiKey ? new Anthropic({ apiKey }) : null;
const root = path.resolve(process.env.WORKSPACE_ROOT || "./workspace");
await fs.mkdir(root, { recursive: true });

function safePath(input: string) {
  const resolved = path.resolve(root, input || ".");
  if (resolved !== root && !resolved.startsWith(root + path.sep)) throw new Error("Workspace 밖의 경로는 접근할 수 없습니다.");
  return resolved;
}
const tools: any[] = [
  { name:"list_files", description:"List files and folders inside the workspace.", input_schema:{type:"object",properties:{path:{type:"string"}},required:[]} },
  { name:"read_file", description:"Read a UTF-8 text file inside the workspace.", input_schema:{type:"object",properties:{path:{type:"string"}},required:["path"]} },
  { name:"write_file", description:"Create or replace a UTF-8 text file inside the workspace. Only do this when the user requested code changes.", input_schema:{type:"object",properties:{path:{type:"string"},content:{type:"string"}},required:["path","content"]} }
];
async function runTool(name:string, input:any) {
  const target = safePath(input.path || ".");
  if (name === "list_files") return (await fs.readdir(target,{withFileTypes:true})).map(x => `${x.isDirectory()?"📁":"📄"} ${x.name}`).join("\n") || "(empty)";
  if (name === "read_file") return await fs.readFile(target,"utf8");
  if (name === "write_file") {
    await fs.mkdir(path.dirname(target),{recursive:true});
    await fs.writeFile(target,input.content,"utf8");
    return `Saved ${path.relative(root,target)}`;
  }
  throw new Error("Unknown tool");
}

app.get("/health", (_req,res) => res.json({ok:true,service:"NOVA CODE"}));
app.post("/api/agent", async (req,res) => {
  try {
    if (!client) return res.status(503).json({error:"백엔드에 ANTHROPIC_API_KEY가 설정되지 않았습니다."});
    const incoming = Array.isArray(req.body.messages) ? req.body.messages : [];
    const messages:any[] = incoming.slice(-20).map((m:any)=>({role:m.role==="assistant"?"assistant":"user",content:String(m.content||"")}));
    const system = `You are NOVA CODE, a careful mobile-first software engineering agent.
You can inspect and edit files only inside the configured workspace using tools.
Before writing files, ensure the user clearly requested implementation or modification.
Explain intended changes briefly. Never claim tests ran unless you actually ran them.
Do not request or reveal secrets. Do not access files outside the workspace.
This mobile starter has no shell execution tool. If a task requires running tests or commands,
explain that limitation and provide the exact command for the user to run on a trusted computer.
Respond in Korean unless the user uses another language.`;
    let response = await client.messages.create({
      model:"claude-sonnet-4-5",
      max_tokens:4096,
      system, tools, messages
    });
    let loops = 0;
    while (response.stop_reason === "tool_use" && loops++ < 5) {
      const toolBlocks = response.content.filter((b:any)=>b.type==="tool_use");
      messages.push({role:"assistant",content:response.content});
      const results = [];
      for (const b of toolBlocks) {
        try {
          const output = await runTool(b.name,b.input);
          results.push({type:"tool_result",tool_use_id:b.id,content:String(output)});
        } catch(e:any) {
          results.push({type:"tool_result",tool_use_id:b.id,is_error:true,content:e.message});
        }
      }
      messages.push({role:"user",content:results});
      response = await client.messages.create({model:"claude-sonnet-4-5",max_tokens:4096,system,tools,messages});
    }
    const reply = response.content.filter((b:any)=>b.type==="text").map((b:any)=>b.text).join("\n") || "작업이 종료되었습니다.";
    res.json({reply});
  } catch(e:any) {
    res.status(500).json({error:e.message || "Internal server error"});
  }
});
const port = Number(process.env.PORT || 8787);
app.listen(port,"0.0.0.0",()=>console.log(`NOVA CODE server listening on ${port}; workspace=${root}`));
