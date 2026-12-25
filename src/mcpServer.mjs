import fs from 'node:fs';
import { executeToolAsync, MCP_TOOL_DEFINITIONS } from './tools.mjs';
import { getPrompt, MCP_PROMPT_DEFINITIONS } from './prompts.mjs';

const PKG_VERSION = JSON.parse(
  fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')
).version;

const SERVER_INFO = {
  name: 'linecut-mcp',
  version: PKG_VERSION,
};

const SUPPORTED_PROTOCOL_VERSION = '2024-11-05';

function writeJsonRpc(msg, framed = false) {
  const json = JSON.stringify(msg);
  if (framed) {
    const len = Buffer.byteLength(json, 'utf8');
    process.stdout.write(`Content-Length: ${len}\r\n\r\n${json}`);
  } else {
    process.stdout.write(`${json}\n`);
  }
}

async function handleJsonRpcRequest(req, useFramedOutput) {
  if (!req || typeof req !== 'object') return;
  const { id, method, params } = req;
  const hasId = id !== undefined && id !== null;

  if (method === 'notifications/initialized' || method === 'initialized') {
    return;
  }

  if (method === 'initialize') {
    if (!hasId) return;
    const requestedVersion =
      params && typeof params.protocolVersion === 'string'
        ? params.protocolVersion
        : SUPPORTED_PROTOCOL_VERSION;
    writeJsonRpc(
      {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: requestedVersion || SUPPORTED_PROTOCOL_VERSION,
          capabilities: {
            tools: { listChanged: false },
            prompts: { listChanged: false },
          },
          serverInfo: SERVER_INFO,
          instructions:
            'Linecut SVG icon MCP server: runs the offline Free core catalog (Outline & Filled) with zero API keys, and connects directly to the Linecut Studio Pro API (/api/pro/status, /api/pro/search, /api/pro/render) when LINECUT_API_KEY is configured for Pro-only packs (US S&P 500 & HK Hang Seng stocks, AI & Dev, Trading & Charting, Global Signature Foods, Occupations, Mascots) and all 12 coordinated styles.',
        },
      },
      useFramedOutput
    );
    return;
  }

  if (method === 'ping') {
    if (hasId) {
      writeJsonRpc({ jsonrpc: '2.0', id, result: {} }, useFramedOutput);
    }
    return;
  }

  if (method === 'tools/list') {
    if (hasId) {
      writeJsonRpc(
        {
          jsonrpc: '2.0',
          id,
          result: { tools: MCP_TOOL_DEFINITIONS },
        },
        useFramedOutput
      );
    }
    return;
  }

  if (method === 'prompts/list') {
    if (hasId) {
      writeJsonRpc(
        {
          jsonrpc: '2.0',
          id,
          result: { prompts: MCP_PROMPT_DEFINITIONS },
        },
        useFramedOutput
      );
    }
    return;
  }

  if (method === 'prompts/get') {
    if (!hasId) return;
    const promptName = typeof params?.name === 'string' ? params.name.trim() : '';
    if (!promptName) {
      writeJsonRpc(
        {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: 'Prompt name is required.' },
        },
        useFramedOutput
      );
      return;
    }
    const outcome = getPrompt(promptName, params?.arguments ?? {});
    if (!outcome.ok) {
      writeJsonRpc(
        {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: outcome.error },
        },
        useFramedOutput
      );
      return;
    }
    writeJsonRpc(
      {
        jsonrpc: '2.0',
        id,
        result: outcome.data,
      },
      useFramedOutput
    );
    return;
  }

  if (method === 'tools/call') {
    if (!hasId) return;
    const toolName = params?.name;
    const toolArgs = params?.arguments ?? {};
    try {
      const outcome = await executeToolAsync(toolName, toolArgs);
      writeJsonRpc(
        {
          jsonrpc: '2.0',
          id,
          result: outcome.ok
            ? {
                content: [{ type: 'text', text: JSON.stringify(outcome.data, null, 2) }],
                isError: false,
              }
            : {
                content: [{ type: 'text', text: outcome.error }],
                isError: true,
              },
        },
        useFramedOutput
      );
    } catch (err) {
      writeJsonRpc(
        {
          jsonrpc: '2.0',
          id,
          error: {
            code: -32603,
            message: err instanceof Error ? err.message : 'Internal tool error',
          },
        },
        useFramedOutput
      );
    }
    return;
  }

  if (hasId) {
    writeJsonRpc(
      {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      },
      useFramedOutput
    );
  }
}

export function startMcpServer() {
  let buffer = Buffer.alloc(0);
  let requestChain = Promise.resolve();
  let stdinEnded = false;

  const enqueueRequest = (parsed, useFramedOutput) => {
    requestChain = requestChain
      .then(() => handleJsonRpcRequest(parsed, useFramedOutput))
      .catch((err) => {
        if (parsed && parsed.id !== undefined && parsed.id !== null) {
          writeJsonRpc(
            {
              jsonrpc: '2.0',
              id: parsed.id,
              error: {
                code: -32603,
                message: err instanceof Error ? err.message : 'Internal server error',
              },
            },
            useFramedOutput
          );
        }
      });
  };

  const MAX_BUFFER_BYTES = 10 * 1024 * 1024;
  const DOUBLE_CRLF = Buffer.from('\r\n\r\n');
  const DOUBLE_LF = Buffer.from('\n\n');

  const processBuffer = () => {
    while (buffer.length > 0) {
      if (buffer.length > MAX_BUFFER_BYTES) {
        buffer = Buffer.alloc(0);
        writeJsonRpc(
          {
            jsonrpc: '2.0',
            id: null,
            error: { code: -32700, message: 'Message exceeded maximum buffer limit.' },
          },
          false
        );
        return;
      }

      // Skip leading blank lines or whitespace before deciding framed header vs NDJSON line
      let leadingOffset = 0;
      while (
        leadingOffset < buffer.length &&
        (buffer[leadingOffset] === 0x20 ||
          buffer[leadingOffset] === 0x09 ||
          buffer[leadingOffset] === 0x0d ||
          buffer[leadingOffset] === 0x0a)
      ) {
        leadingOffset++;
      }
      if (leadingOffset > 0) {
        buffer = buffer.subarray(leadingOffset);
      }
      if (buffer.length === 0) return;

      const firstByte = buffer[0];
      const looksLikeJson = firstByte === 0x7b || firstByte === 0x5b; // '{' or '['

      if (!looksLikeJson) {
        const crlfIdx = buffer.indexOf(DOUBLE_CRLF);
        const lfIdx = buffer.indexOf(DOUBLE_LF);
        let headerEnd = -1;
        let sepLen = 0;
        if (crlfIdx !== -1 && (lfIdx === -1 || crlfIdx < lfIdx)) {
          headerEnd = crlfIdx;
          sepLen = 4;
        } else if (lfIdx !== -1) {
          headerEnd = lfIdx;
          sepLen = 2;
        }

        if (headerEnd === -1) {
          // Wait for more bytes unless a single line clearly isn't an HTTP header
          const firstNl = buffer.indexOf(0x0a);
          if (firstNl !== -1 && !buffer.subarray(0, firstNl).toString('utf8').includes(':')) {
            buffer = buffer.subarray(firstNl + 1);
            continue;
          }
          return;
        }

        const header = buffer.subarray(0, headerEnd).toString('utf8');
        const match = /^Content-Length:\s*(\d+)\s*$/im.exec(header);
        if (!match) {
          buffer = buffer.subarray(headerEnd + sepLen);
          writeJsonRpc(
            {
              jsonrpc: '2.0',
              id: null,
              error: { code: -32700, message: 'Missing or invalid Content-Length header.' },
            },
            true
          );
          continue;
        }

        const contentLen = Number(match[1]);
        const payloadStart = headerEnd + sepLen;
        if (buffer.length < payloadStart + contentLen) return;

        const bodyBuf = buffer.subarray(payloadStart, payloadStart + contentLen);
        buffer = buffer.subarray(payloadStart + contentLen);

        try {
          const parsed = JSON.parse(bodyBuf.toString('utf8'));
          enqueueRequest(parsed, true);
        } catch (err) {
          writeJsonRpc(
            {
              jsonrpc: '2.0',
              id: null,
              error: { code: -32700, message: err instanceof Error ? err.message : 'Parse error' },
            },
            true
          );
        }
        continue;
      }

      const newlineIdx = buffer.indexOf(0x0a);
      if (newlineIdx === -1) return;

      const line = buffer.subarray(0, newlineIdx).toString('utf8').trim();
      buffer = buffer.subarray(newlineIdx + 1);
      if (!line) continue;

      try {
        const parsed = JSON.parse(line);
        enqueueRequest(parsed, false);
      } catch (err) {
        writeJsonRpc(
          {
            jsonrpc: '2.0',
            id: null,
            error: { code: -32700, message: err instanceof Error ? err.message : 'Parse error' },
          },
          false
        );
      }
    }
  };

  process.stdin.on('data', (chunk) => {
    const incoming = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
    buffer = Buffer.concat([buffer, incoming]);
    processBuffer();
  });

  process.stdin.on('end', () => {
    if (stdinEnded) return;
    stdinEnded = true;
    void requestChain.finally(() => {
      process.stdout.write('', () => {
        process.exit(0);
      });
    });
  });

  process.stdin.resume();
}
