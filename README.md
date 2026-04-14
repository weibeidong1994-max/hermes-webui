# Hermes WebUI

Hermes Agent 的浏览器界面 — 基于 Lit 3 构建的单页应用，支持对话管理、流式响应（SSE）和配置管理。

## 系统要求

- **Node.js** >= 18.0（仅开发/构建时需要）
- **Python** >= 3.11
- **pip** 最新版本

## 快速开始

```bash
cd webui

# 方式一：一步构建 + 安装
bash build_package.sh && pip install .

# 方式二：分步执行
npm run build
pip install .

# 启动 Hermes Agent
hermes --platform api_server
# 访问 http://127.0.0.1:8642/ui/
```

## 安装

### 从源码安装（开发者 / 贡献者）

```bash
# 克隆项目
git clone https://github.com/NousResearch/hermes-agent.git
cd hermes-agent/webui

# 构建并安装
bash build_package.sh
pip install .

# 启动
hermes --platform api_server
```

### 从 PyPI 安装（用户）

```bash
# 仅安装 WebUI（需要已有 hermes-agent 环境）
pip install hermes-webui

# 一步到位：安装 WebUI + Hermes Agent + 消息平台依赖
pip install hermes-webui[standalone]
```

### 构建离线安装包（Wheel）

```bash
cd webui
bash build_package.sh
pip wheel . -w dist_python/
# 分发 dist_python/hermes-webui-1.0.0-py3-none-any.whl 给其他机器
```

## 使用

### 启动 WebUI

安装后，通过以下任一方式启动：

```bash
# 方式一：使用 hermes CLI（推荐）
hermes --platform api_server

# 方式二：独立启动
python -m hermes_webui

# 方式三：Docker / 非交互环境
python -c "from gateway.platforms.api_server import APIServerAdapter; ..."
```

启动后访问 **http://127.0.0.1:8642/ui/**

### 配置说明

通过环境变量或 `config.yaml` 配置 API Server：

| 配置项 | 环境变量 | 默认值 | 说明 |
|--------|----------|--------|------|
| 监听地址 | `API_SERVER_HOST` | `127.0.0.1` | 建议生产环境改为 `0.0.0.0` 并配合反向代理 |
| 监听端口 | `API_SERVER_PORT` | `8642` | HTTP 端口 |
| API 密钥 | `API_SERVER_KEY` | 无 | 开启网络访问**必须**设置此密钥 |
| CORS 来源 | `API_SERVER_CORS_ORIGINS` | `*` | 允许的前端域名，逗号分隔 |
| 默认模型 | `API_SERVER_MODEL` | 无 | 使用的 AI 模型 |
| 模型厂商 | `API_SERVER_MODEL_PROVIDER` | `openai` | `openai` / `anthropic` / 等 |

### 认证

API Server 支持 Bearer Token 认证。设置密钥后，所有 API 请求需携带：

```bash
curl -H "Authorization: Bearer YOUR_API_KEY" http://127.0.0.1:8642/v1/models
```

> **重要**：如果将服务暴露到网络（`host` 设为 `0.0.0.0`），必须设置 `API_SERVER_KEY`，否则服务拒绝启动。

## 部署

### 本地开发

```bash
cd webui
npm install

# 两个终端分别运行：
npm run dev          # 前端热更新，访问 http://localhost:3000/ui/
hermes --platform api_server   # 后端 API，端口 8642
```

### 服务器部署（Ubuntu / Debian）

```bash
# 1. 安装依赖
sudo apt update && sudo apt install -y python3.11 python3-pip nodejs npm

# 2. 安装 hermes-webui
pip install hermes-webui[standalone]

# 3. 配置 systemd 服务
sudo tee /etc/systemd/system/hermes-webui.service > /dev/null << 'EOF'
[Unit]
Description=Hermes Agent WebUI
After=network.target

[Service]
Type=simple
User=www-data
Environment="API_SERVER_HOST=0.0.0.0"
Environment="API_SERVER_PORT=8642"
Environment="API_SERVER_KEY=YOUR_SECRET_KEY"
ExecStart=/usr/bin/python3 -m hermes_webui
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# 4. 启动服务
sudo systemctl daemon-reload
sudo systemctl enable hermes-webui
sudo systemctl start hermes-webui

# 5. 配置 Nginx 反向代理（可选，推荐）
sudo tee /etc/nginx/sites-available/hermes-webui > /dev/null << 'EOF'
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:8642;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/hermes-webui /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

> 建议配合 Nginx 配置 SSL（HTTPS），可以使用 Let's Encrypt：
> `sudo certbot --nginx -d your-domain.com`

### Docker 部署

```dockerfile
# Dockerfile.webui
FROM python:3.11-slim

RUN pip install hermes-webui[standalone]

ENV API_SERVER_HOST=0.0.0.0
ENV API_SERVER_PORT=8642
ENV API_SERVER_KEY=change_me_in_production

EXPOSE 8642

CMD ["python", "-m", "hermes_webui"]
```

```bash
# 构建镜像
docker build -f Dockerfile.webui -t hermes-webui .

# 运行容器
docker run -d \
  --name hermes-webui \
  -p 8642:8642 \
  -e API_SERVER_KEY=your_secret_key \
  hermes-webui
```

### Docker Compose 完整部署

```yaml
# docker-compose.yml
version: '3.8'
services:
  hermes-webui:
    build: .
    container_name: hermes-webui
    ports:
      - "8642:8642"
    environment:
      - API_SERVER_HOST=0.0.0.0
      - API_SERVER_PORT=8642
      - API_SERVER_KEY=change_me_in_production
      - API_SERVER_CORS_ORIGINS=https://your-frontend.com
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8642/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  nginx:
    image: nginx:latest
    container_name: hermes-nginx
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - hermes-webui
    restart: unless-stopped
```

## 工作原理

### 与 hermes-agent 的集成

`gateway/platforms/api_server.py` 通过两种模式发现 WebUI 静态文件：

1. **开发模式**：直接从 `webui/dist/` 读取构建产物（路径相对于 gateway 源码）
2. **生产模式**：通过 `import hermes_webui` 找到 `hermes_webui/static/` 目录

安装 `hermes-webui` 包后，Hermes Agent 的 API Server 会自动发现并服务 WebUI 静态文件，无需额外配置。

### API 端点

WebUI 前端调用以下 API 端点（均由 `api_server.py` 提供）：

| 端点 | 方法 | 说明 |
|------|------|------|
| `/v1/chat/completions` | POST | 对话（SSE 流式响应） |
| `/v1/models` | GET | 获取可用模型列表 |
| `/api/sessions` | GET | 获取会话列表 |
| `/api/sessions/{id}` | GET/DELETE | 获取/删除会话 |
| `/api/sessions/{id}/messages` | GET | 获取会话消息 |
| `/api/config` | GET/PATCH | 获取/更新配置 |

### 技术栈

| 层级 | 技术 | 用途 |
|------|------|------|
| 前端框架 | Lit 3.2 | Web Components |
| 构建工具 | Vite 5.4 | 开发服务器 + 生产构建 |
| 语言 | TypeScript 5.6 | 类型安全 |
| Markdown | marked 14.0 | 消息渲染 |
| 代码高亮 | highlight.js 11.10 | 代码块渲染 |
| 后端 | aiohttp | Hermes Agent 内置 HTTP 服务器 |

## 目录结构

```
webui/
├── hermes_webui/          # Python 包
│   ├── __init__.py        # 包元数据 + get_static_dir()
│   ├── __main__.py        # python -m hermes_webui 入口
│   └── static/            # 构建产物（由 build_package.sh 生成）
├── src/                   # TypeScript 前端源码
├── dist/                  # Vite 构建输出（开发用）
├── pyproject.toml         # Python 包配置
├── package.json           # npm 前端配置
├── vite.config.ts         # Vite 配置
├── build_package.sh       # 构建脚本
└── README.md              # 本文件
```

## 常见问题

**Q: 安装后 WebUI 不显示？**
A: 确保 `hermes_webui/static/` 目录中有构建产物。如果是手动安装，先运行 `bash build_package.sh`。

**Q: 如何更新 WebUI？**
A: 拉取最新代码后，重新运行 `bash build_package.sh && pip install .`。

**Q: 可以不安装 hermes-agent 单独使用吗？**
A: 不行。WebUI 需要 Hermes Agent 的 API Server 来提供后端服务。安装 `hermes-webui[standalone]` 会同时安装所需依赖。

**Q: 服务暴露到公网安全吗？**
A: 必须设置 `API_SERVER_KEY`（Bearer Token）并通过 HTTPS 访问。建议使用 Nginx/Caddy 等反向代理配合 SSL 证书。

**Q: 如何自定义端口？**
A: 设置环境变量 `API_SERVER_PORT=8080` 或在 `config.yaml` 中配置 `platforms.api_server.port`。
