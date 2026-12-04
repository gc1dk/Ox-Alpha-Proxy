const { test, describe } = require('node:test');
const assert = require('node:assert');
const path = require('path');

const server = require('../server.js');
const { parseToolCalls, stripToolBlock } = server;

describe('parseToolCalls — every IDE/CLI format', () => {
  test('fenced ```json tool_calls block (Cline/Continue style)', () => {
    const t = 'Working on it.\n```json\n{"tool_calls":[{"id":"c1","type":"function","function":{"name":"bash","arguments":"{\\"command\\":\\"ls\\"}"}}]}\n```';
    const calls = parseToolCalls(t);
    assert.ok(calls && calls.length === 1);
    assert.equal(calls[0].name, 'bash');
    assert.deepEqual(JSON.parse(calls[0].arguments), { command: 'ls' });
  });

  test('raw JSON object with tool_calls (aider/Zed style)', () => {
    const t = 'Here: {"tool_calls":[{"name":"list_files","arguments":{"path":"."}}]}';
    const calls = parseToolCalls(t);
    assert.ok(calls && calls[0].name === 'list_files');
  });

  test('XML-style tool_call tags (some open models)', () => {
    const t = '<tool_call>{"name":"python","arguments":{"code":"print(1)"}}</tool_call>';
    const calls = parseToolCalls(t);
    assert.ok(calls && calls[0].name === 'python');
    assert.deepEqual(JSON.parse(calls[0].arguments), { code: 'print(1)' });
  });

  test('legacy function_call shape', () => {
    const t = '{"function_call":{"name":"bash","arguments":"{\\"command\\":\\"dir\\"}"}}';
    const calls = parseToolCalls(t);
    assert.ok(calls && calls[0].name === 'bash');
  });

  test('object-arguments in fenced block (hermes style)', () => {
    const t = '```json\n{"tool_calls":[{"id":"x","function":{"name":"write_file","arguments":{"path":"a.txt","content":"hi"}}}]}\n```';
    const calls = parseToolCalls(t);
    assert.ok(calls && calls[0].name === 'write_file');
    assert.equal(JSON.parse(calls[0].arguments).path, 'a.txt');
  });

  test('no tools returns null; stripToolBlock removes blocks', () => {
    assert.equal(parseToolCalls('plain answer, no JSON'), null);
    const cleaned = stripToolBlock('A\n```json\n{"tool_calls":[{"name":"bash"}]}\n```\nB');
    assert.equal(cleaned.replace(/\n+/g, '\n'), 'A\nB');
  });
});

describe('search + stats endpoints (offline contract)', () => {
  const fs2 = require('fs');
  test('server exposes /api/search and /api/stats with client scoping', () => {
    const src = fs2.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
    assert.match(src, /app\.get\('\/api\/search'/);
    assert.match(src, /app\.get\('\/api\/stats'/);
    assert.match(src, /ownedChats\(clientId\)/);
    assert.match(src, /snippet/);
    assert.match(src, /approxTokens/);
  });

  test('README documents shortcuts, search, mic, paste, dnd, tools', () => {
    const src = fs2.readFileSync(path.join(__dirname, '../README.md'), 'utf8');
    for (const needle of ['Ctrl/Cmd+K', 'Search chats', 'mic dictation', 'paste', 'drag-drop', 'tool_choice']) {
      assert.ok(src.includes(needle), 'README must mention ' + needle);
    }
  });
});