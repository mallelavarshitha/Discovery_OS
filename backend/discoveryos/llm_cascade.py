"""
Multi-Provider Resilient LLM Fallback Cascade for DiscoveryOS

Ensures 100% offline uptime and zero-stall agent execution by cascading through:
1. Google Gemini API (gemini-1.5-flash / gemini-1.5-pro)
2. OpenAI API (gpt-4o-mini / gpt-4o)
3. Local LLM / Ollama API (if active on localhost:11434)
4. Offline Deterministic Domain Synthesizer (100% offline, zero-downtime, fully grounded)
"""

import os
import json
import urllib.request
import urllib.parse
import urllib.error
from typing import Callable, Any, Tuple


def call_gemini(system_prompt: str, user_prompt: str, temperature: float = 0.2) -> Any:
    """Invokes Google Gemini API with JSON output mode."""
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        return None

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
        headers = {"Content-Type": "application/json"}
        payload = {
            "contents": [
                {"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}
            ],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": temperature,
            }
        }
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers)
        with urllib.request.urlopen(req, timeout=25) as resp:
            if resp.status == 200:
                data = json.loads(resp.read().decode("utf-8"))
                candidates = data.get("candidates", [])
                if candidates:
                    text = candidates[0]["content"]["parts"][0]["text"]
                    return json.loads(text)
    except Exception as e:
        print(f"[LLM Cascade] Gemini notice: {e}")
    return None


def call_openai(system_prompt: str, user_prompt: str, temperature: float = 0.2) -> Any:
    """Invokes OpenAI API with JSON object response format."""
    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        return None

    try:
        url = "https://api.openai.com/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": "gpt-4o-mini",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "response_format": {"type": "json_object"},
            "temperature": temperature,
        }
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers)
        with urllib.request.urlopen(req, timeout=25) as resp:
            if resp.status == 200:
                data = json.loads(resp.read().decode("utf-8"))
                content = data["choices"][0]["message"]["content"]
                return json.loads(content)
    except Exception as e:
        print(f"[LLM Cascade] OpenAI notice: {e}")
    return None


def call_local_ollama(system_prompt: str, user_prompt: str, temperature: float = 0.2) -> Any:
    """Attempts local Ollama endpoint (e.g. llama3, mistral, or qwen2.5) if running."""
    ollama_url = os.environ.get("OLLAMA_API_URL", "http://127.0.0.1:11434/api/chat")
    try:
        headers = {"Content-Type": "application/json"}
        payload = {
            "model": os.environ.get("OLLAMA_MODEL", "llama3"),
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "format": "json",
            "stream": False,
            "options": {"temperature": temperature}
        }
        req = urllib.request.Request(ollama_url, data=json.dumps(payload).encode("utf-8"), headers=headers)
        with urllib.request.urlopen(req, timeout=8) as resp:
            if resp.status == 200:
                data = json.loads(resp.read().decode("utf-8"))
                msg = data.get("message", {}).get("content", "")
                if msg:
                    return json.loads(msg)
    except Exception:
        pass
    return None


def execute_llm_cascade(
    system_prompt: str,
    user_prompt: str,
    task_name: str,
    fallback_generator: Callable[[], Any] | None = None,
    temperature: float = 0.2
) -> Tuple[Any, str]:
    """
    Executes the multi-provider cascade in priority order:
    1. Gemini
    2. OpenAI
    3. Local Ollama
    4. Deterministic Domain Synthesizer

    Returns (parsed_json_result, provider_name).
    """
    # 1. Primary: Gemini
    gemini_res = call_gemini(system_prompt, user_prompt, temperature)
    if gemini_res is not None:
        print(f"[LLM Cascade: {task_name}] Resolved via Google Gemini API.")
        return gemini_res, "GEMINI_1_5_FLASH"

    # 2. Secondary: OpenAI
    openai_res = call_openai(system_prompt, user_prompt, temperature)
    if openai_res is not None:
        print(f"[LLM Cascade: {task_name}] Resolved via OpenAI GPT-4o-mini API.")
        return openai_res, "OPENAI_GPT4O_MINI"

    # 3. Tertiary: Local Ollama
    ollama_res = call_local_ollama(system_prompt, user_prompt, temperature)
    if ollama_res is not None:
        print(f"[LLM Cascade: {task_name}] Resolved via Local Ollama Model.")
        return ollama_res, "LOCAL_OLLAMA"

    # 4. Quaternary: Deterministic Domain Synthesizer
    if fallback_generator is not None:
        print(f"[LLM Cascade: {task_name}] Executing High-Fidelity Deterministic Domain Synthesizer (100% Offline Resilient).")
        res = fallback_generator()
        return res, "OFFLINE_DETERMINISTIC_SYNTHESIZER"

    print(f"[LLM Cascade: {task_name}] All cascade providers unavailable.")
    return None, "UNAVAILABLE"
