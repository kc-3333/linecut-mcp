import fs from 'node:fs';
import { executeTool, MCP_TOOL_DEFINITIONS } from './tools.mjs';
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

function handleJsonRpcRequest(req, useFramedOutput) {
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
    const outcome = executeTool(toolName, toolArgs);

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

  const processBuffer = () => {
    while (buffer.length > 0) {
      const asText = buffer.toString('utf8');
      if (asText.startsWith('Content-Length:')) {
        const sepIdx = asText.indexOf('\r\n\r\n');
        const altSepIdx = sepIdx === -1 ? asText.indexOf('\n\n') : -1;
        const headerEnd = sepIdx !== -1 ? sepIdx : altSepIdx;
        const sepLen = sepIdx !== -1 ? 4 : 2;
        if (headerEnd === -1) return;

        const header = asText.slice(0, headerEnd);
        const match = /Content-Length:\s*(\d+)/i.exec(header);
        if (!match) {
          buffer = Buffer.alloc(0);
          return;
        }
        const contentLen = Number(match[1]);
        const headerBytes = Buffer.byteLength(header, 'utf8') + sepLen;
        if (buffer.length < headerBytes + contentLen) return;

        const bodyBuf = buffer.subarray(headerBytes, headerBytes + contentLen);
        buffer = buffer.subarray(headerBytes + contentLen);

        try {
          const parsed = JSON.parse(bodyBuf.toString('utf8'));
          handleJsonRpcRequest(parsed, true);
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

      const newlineIdx = buffer.indexOf('\n');
      if (newlineIdx === -1) return;

      const line = buffer.subarray(0, newlineIdx).toString('utf8').trim();
      buffer = buffer.subarray(newlineIdx + 1);
      if (!line) continue;

      try {
        const parsed = JSON.parse(line);
        handleJsonRpcRequest(parsed, false);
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
    process.exit(0);
  });

  process.stdin.resume();
}
