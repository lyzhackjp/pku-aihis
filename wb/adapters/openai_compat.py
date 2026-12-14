"""通用适配：OpenAI 兼容的 chat/completions 接口（Kimi 开放平台、DeepSeek 等）。

不用工具调用：宿主先按清单读出授权材料，一次交给模型；模型只返回文本，由宿主写入产物。
Key 只从环境变量读；请求元数据不含 Key。
"""
from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.request


def build(provider: dict, model: str, messages: list, max_tokens: int = 8192, extra: dict | None = None) -> tuple:
    base = provider["base_url"].rstrip("/")
    url = base if base.endswith("/chat/completions") else base + "/chat/completions"
    if not url.startswith("https://"):
        raise ValueError("远程接口须用 HTTPS")
    body = {"model": model, "messages": messages, "stream": False}
    effort = provider.get("reasoning_effort")
    if model.startswith("kimi-k3"):
        # K3 系列始终先思考；输出上限须给思考留出余量（沿用课程 api.mjs 的做法）
        body["max_completion_tokens"] = max(max_tokens, 32768)
        body["reasoning_effort"] = effort or "low"
    elif model.startswith("deepseek-"):
        # DeepSeek V4 系列默认思考：上限须给思考留出余量（沿用课程 api.mjs：至少 32768，低思考强度）
        body["max_tokens"] = max(max_tokens, 32768)
        body["reasoning_effort"] = effort or "low"
    else:
        body["max_tokens"] = max_tokens
        if effort:
            body["reasoning_effort"] = effort
    if extra:  # 本次调用的额外参数（例如关闭思考），原样记入运行记录
        body.update(extra)
        if extra.get("thinking", {}).get("type") == "disabled":
            body.pop("reasoning_effort", None)
            body["max_tokens"] = max_tokens
    meta = {"endpoint": url, "model": model, "params": {k: v for k, v in body.items() if k not in ("messages",)}}
    return url, body, meta


def call(provider: dict, model: str, messages: list, max_tokens: int = 8192, timeout: int = 600, extra: dict | None = None) -> dict:
    url, body, meta = build(provider, model, messages, max_tokens, extra)
    key = os.environ.get(provider["key_env"], "")
    if not key:
        raise RuntimeError(f"缺少 {provider['key_env']}：请先运行设置 Key 的脚本")
    req = urllib.request.Request(url, data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
                                 headers={"Content-Type": "application/json", "Authorization": "Bearer " + key})
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "replace")[:2000]
        raise RuntimeError(f"接口返回 HTTP {e.code}：{detail}") from None
    choice = (raw.get("choices") or [{}])[0]
    msg = choice.get("message") or {}
    text = msg.get("content") or ""
    if not text:
        raise RuntimeError("接口未返回正文（可能思考耗尽了输出上限）")
    return {"text": text, "reasoning": msg.get("reasoning_content"), "model_returned": raw.get("model"),
            "finish_reason": choice.get("finish_reason"), "usage": raw.get("usage"), "id": raw.get("id"),
            "seconds": round(time.time() - t0, 1), "request_meta": meta}
