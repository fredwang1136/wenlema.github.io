const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = __dirname;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
};

const hexagrams = [
  {
    name: "乾为天",
    lines: [1, 1, 1, 1, 1, 1],
    classic: "元，亨，利，贞。",
    reading: "乾卦六爻皆阳，象为天行健。此问宜主动明朗，以正道推进；若心中已有方向，关键不在求快，而在守住节奏与边界。"
  },
  {
    name: "坤为地",
    lines: [0, 0, 0, 0, 0, 0],
    classic: "元亨，利牝马之贞。君子有攸往，先迷后得主。",
    reading: "坤卦重在承载与顺势。此事先不宜强出头，观察局面、借力成形更有利；慢处不是退让，而是在等合适的位置显现。"
  },
  {
    name: "水雷屯",
    lines: [1, 0, 0, 0, 1, 0],
    classic: "元亨，利贞。勿用有攸往，利建侯。",
    reading: "屯为草创之难，事情初起多阻。你问的事并非不可行，但眼下要先定基本盘，找可信的人与稳定的规则，再谈扩张。"
  },
  {
    name: "山水蒙",
    lines: [0, 1, 0, 0, 0, 1],
    classic: "亨。匪我求童蒙，童蒙求我。",
    reading: "蒙卦示意信息尚未清明。此问需要先把不知道的部分问清楚，避免凭情绪补全答案；诚恳求证，会比急着判断更快接近真相。"
  },
  {
    name: "水天需",
    lines: [1, 1, 1, 0, 1, 0],
    classic: "有孚，光亨，贞吉。利涉大川。",
    reading: "需卦是等待中的蓄势。此事有可成之象，但不能硬催，宜准备材料、修正表达，等时机到来再跨过去。"
  },
  {
    name: "天水讼",
    lines: [0, 1, 0, 1, 1, 1],
    classic: "有孚，窒惕，中吉，终凶。",
    reading: "讼卦提示分歧与争执。你问的事若继续硬碰，容易消耗；最好回到事实、契约和共同目标上，见好即收。"
  },
  {
    name: "地水师",
    lines: [0, 1, 0, 0, 0, 0],
    classic: "贞，丈人吉，无咎。",
    reading: "师卦讲组织与纪律。此问需要一个能镇得住局面的人或方法，靠一时热情不够，靠秩序、分工和耐性更稳。"
  },
  {
    name: "风火家人",
    lines: [1, 0, 1, 0, 1, 1],
    classic: "利女贞。",
    reading: "家人卦重在内外有序。此事的答案藏在关系与位置里，先把各自责任说清楚，温和但坚定，局面会比想象中更容易归位。"
  },
  {
    name: "火泽睽",
    lines: [1, 1, 0, 1, 0, 1],
    classic: "小事吉。",
    reading: "睽为相背而未必相绝。你问的事当前不适合求大同，先从小的共识入手；能互相看见差异，反而还有转圜。"
  },
  {
    name: "雷火丰",
    lines: [1, 0, 1, 1, 0, 0],
    classic: "亨，王假之，勿忧，宜日中。",
    reading: "丰卦为盛大明亮，也提醒盛极易散。此问若已有成果，应趁势处理关键事项；不要被热闹遮住真正需要落定的决定。"
  },
  {
    name: "风山渐",
    lines: [0, 0, 1, 0, 1, 1],
    classic: "女归吉，利贞。",
    reading: "渐卦像鸿雁循序而进。此事宜慢慢建立信任与结构，越是重要，越不能跳步；按次序走，反而能走得远。"
  },
  {
    name: "水火既济",
    lines: [1, 0, 1, 0, 1, 0],
    classic: "亨小，利贞。初吉终乱。",
    reading: "既济表示阶段性完成，但也暗含后续松动。你问的事现在看似已有答案，仍需复查细节，尤其是收尾、承诺和后续维护。"
  }
];

const recentReadings = [];

function json(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function sanitizeQuestion(question) {
  return String(question || "").replace(/\s+/g, " ").trim().slice(0, 120);
}

function drawHexagram() {
  return hexagrams[crypto.randomInt(hexagrams.length)];
}

function buildReading(question, hexagram) {
  return {
    id: crypto.randomUUID(),
    question,
    createdAt: new Date().toISOString(),
    hexagram: {
      name: hexagram.name,
      lines: hexagram.lines,
      classic: hexagram.classic,
      reading: `${hexagram.reading} 就“${question}”而言，卦意更像是在提示你先辨明势，再决定力往何处用。`
    }
  };
}

async function readRequestBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
    if (Buffer.concat(chunks).length > 8192) {
      throw new Error("Request body is too large.");
    }
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function handleDivination(req, res) {
  try {
    const body = await readRequestBody(req);
    const payload = body ? JSON.parse(body) : {};
    const question = sanitizeQuestion(payload.question);

    if (!question) {
      json(res, 400, { error: "请先留下一个清晰的问题。" });
      return;
    }

    const reading = buildReading(question, drawHexagram());
    recentReadings.unshift(reading);
    recentReadings.splice(24);
    json(res, 200, reading);
  } catch (error) {
    json(res, 400, { error: "起卦失败，请稍后再试。" });
  }
}

async function serveStatic(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  const safePath = path.normalize(decodeURIComponent(requestUrl.pathname)).replace(/^(\.\.[/\\])+/, "");
  const requestedPath = safePath === "/" ? "/index.html" : safePath;
  const filePath = path.join(PUBLIC_DIR, requestedPath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
      "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=3600"
    });
    res.end(data);
  } catch (error) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/api/health") {
    json(res, 200, { ok: true, recentCount: recentReadings.length });
    return;
  }

  if (req.method === "POST" && req.url === "/api/divination") {
    await handleDivination(req, res);
    return;
  }

  if (req.method === "GET") {
    await serveStatic(req, res);
    return;
  }

  json(res, 405, { error: "Method not allowed" });
});

server.listen(PORT, () => {
  console.log(`六爻问卦网站运行中：http://localhost:${PORT}`);
});
