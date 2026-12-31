# Chatbot

A small ChatGPT-style web chat where every assistant reply comes from a configurable LLM. The app uses an OpenAI-compatible Chat Completions API and has no third-party runtime dependencies.

## Requirements

- Node.js 18 or newer
- An API key for an LLM provider that supports the OpenAI Chat Completions format

## Run

In PowerShell, from this folder:

```powershell
$env:LLM_API_KEY = "your-api-key"
$env:LLM_MODEL = "gpt-4.1-mini"
node server.js
```

Open <http://localhost:3000>.

For a compatible provider, set `LLM_BASE_URL` to its API base URL (the server appends `/chat/completions`). For example, use `https://api.openai.com/v1` for OpenAI. You can also set `PORT` to change the local port.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `LLM_API_KEY` | none | Provider API key (required) |
| `LLM_MODEL` | `gpt-4.1-mini` | Model name sent to the provider |
| `LLM_BASE_URL` | `https://api.openai.com/v1` | OpenAI-compatible API base URL |
| `PORT` | `3000` | Local web server port |

The conversation history is held in the browser and sent to the server for each turn. The server forwards it to the LLM; it does not generate canned assistant replies. Keep your API key private and do not commit it to source control.

## Notes

This is a starter project. Provider usage may incur charges, and the model can make mistakes. No conversation history is saved on the server.
