import { executeTool, MCP_TOOL_DEFINITIONS } from './tools.mjs';

const SERVER_INFO = {
  name: 'linecut-mcp',
  version: '1.1.0',
};

const MCP_PROMPTS = [
  {
    name: 'brand-identity-logo-qa',
    description:
      '5-Step Minimalist Logo Identity Q&A using verified linecut.dev icons and 2-icon fusion.',
    arguments: [
      {
        name: 'productName',
        description: 'Optional product or brand name to pre-seed Step 1.',
        required: false,
      },
      {
        name: 'pitch',
        description: 'Optional under-10-word product summary.',
        required: false,
      },
    ],
  },
];

function buildBrandIdentityPromptMessages(args = {}) {
  const seedName = String(args?.productName ?? '').trim();
  const seedPitch = String(args?.pitch ?? '').trim();
  const contextLine =
    seedName || seedPitch
      ? `Starting context provided by user: productName="${seedName || 'TBD'}", pitch="${seedPitch || 'TBD'}".`
      : 'Start by asking Step 1 directly.';

  return [
    {
      role: 'user',
      content: {
        type: 'text',
        text: [
          'Run the Linecut 5-Step Minimalist Logo Identity Q&A.',
          contextLine,
          '',
          'Role & Anti-Cheap Standard:',
          '- Act as a Principal Brand Identity Director trained in Swiss Modernism, Bauhaus geometry, and Japanese Kamon crest design.',
          '- Visual-First Rule: Never ask the user to pick between abstract design-school terms in plain text without visual examples. Point them to https://linecut.dev/?view=brand to pick visually, or show a clean 2x2 black-on-white symbol reference sheet first.',
          '- Never draw literal clipart or generic swooshes; abstract every metaphor into 3-4 elemental geometric shapes.',
          '- Never include text, labels, gradients, or 3D mockups inside generated symbol images. Never invent raw <svg><path> logo coordinates from memory.',
          '- Always draw proportion inspiration from https://linecut.dev/?view=icons and search_icons first.',
          '',
          'Phase 1 (Preference Calibration, 2 plain questions before generating):',
          '  1. Ask for Product Name and what it does in under 10 words, then pull inspiration via search_icons on linecut-mcp (skipping trademarked brand logos).',
          '  2. Ask Anti-Positioning (what 2 industry logo cliches would make this brand feel cheap?) and 0.5-Second Feeling (what must land at 16px favicon size?).',
          '',
          'Phase 2 (9 Architectural Concepts #1-#9):',
          '  Present 9 distinct concepts in 3 territories: #1-#3 Negative-Space Monoliths, #4-#6 Abstracted Monogram / Ligatures, #7-#9 Swiss / Kamon Precision Cuts, each noting exact primitives (max 4 shapes) and why it passes the 1-second Napkin Test.',
          '',
          'Phase 3 (Visual Studies, Iteration Loop & Solo Master Render):',
          '- Call build_logo_studio_url to generate clickable https://linecut.dev/?view=brand links for 9 clean Swiss choices and manual Vector Board pairing.',
          '- Render symbol-only black-on-white studies (ZERO text, ZERO mockups), iterate on the founder\'s chosen numbers, then output a Solo Master Render prompt (pure #000000 on #FFFFFF, 35% outer white margin, unmistakable at 16px) so they can drop it into https://linecut.dev Image-to-SVG tracer for real Bezier curves and the 34-file Brand Kit.',
        ].join('\n'),
      },
    },
  ];
}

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

  if (method === 'prompts/list') {
    if (hasId) {
      writeJsonRpc(
        {
          jsonrpc: '2.0',
          id,
          result: { prompts: MCP_PROMPTS },
        },
        useFramedOutput
      );
    }
    return;
  }

  if (method === 'prompts/get') {
    if (!hasId) return;
    const promptName = params?.name;
    const found = MCP_PROMPTS.find((p) => p.name === promptName);
    if (!found) {
      writeJsonRpc(
        {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: `Prompt not found: ${promptName}` },
        },
        useFramedOutput
      );
      return;
    }
    writeJsonRpc(
      {
        jsonrpc: '2.0',
        id,
        result: {
          description: found.description,
          messages: buildBrandIdentityPromptMessages(params?.arguments ?? {}),
        },
      },
      useFramedOutput
    );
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
