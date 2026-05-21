# 六爻问卦动态网站

一个可部署的 Node.js 动态网站原型。前端负责问题输入、过场动画与结果展示；后端负责接收问题、随机起卦、生成解读并返回 JSON。

## 本地运行

```bash
npm start
```

打开：

```text
http://localhost:3000
```

## API

健康检查：

```http
GET /api/health
```

起卦：

```http
POST /api/divination
Content-Type: application/json

{
  "question": "这件事是否值得继续推进？"
}
```

返回：

```json
{
  "id": "uuid",
  "question": "这件事是否值得继续推进？",
  "createdAt": "2026-05-21T09:04:11.511Z",
  "hexagram": {
    "name": "火泽睽",
    "lines": [1, 1, 0, 1, 0, 1],
    "classic": "小事吉。",
    "reading": "..."
  }
}
```

## 部署

Render:

1. 把项目推到 GitHub。
2. 在 Render 新建 Web Service，连接这个仓库。
3. Build Command 使用 `npm install`。
4. Start Command 使用 `npm start`。
5. Render 会通过 `PORT` 环境变量分配端口，服务端已兼容。

如果使用仓库里的 `render.yaml`，Render 也可以直接按配置创建服务。
