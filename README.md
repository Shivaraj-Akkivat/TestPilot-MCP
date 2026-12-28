# TestPilot MCP

**AI-Powered Playwright Automation & MCP Server Evaluation Platform**

A professional Model Context Protocol (MCP) server that bridges AI assistants with Playwright test automation, plus a comprehensive evaluation framework that tests the server itself across functional, validation, reliability, security, and performance dimensions.

## 🎯 Problem Statement

AI assistants can write tests, but they can't reliably *run*, *analyze*, or *maintain* a test suite on their own. TestPilot MCP solves this by exposing Playwright test operations as secure MCP tools, so any MCP-compatible AI client (Claude Code, Claude Desktop, etc.) can discover and execute test operations through a validated, sandboxed interface — and the server's own quality is continuously verified by a built-in evaluation framework.

## ✨ Key Features

### MCP Tools (5)
| Tool | Purpose |
|------|---------|
| `list_tests` | Discovers available Playwright test files in the demo project |
| `run_tests` | Executes an approved test file with input validation and path-traversal protection |
| `get_test_results` | Reads the latest JSON report: totals, pass/fail/skip counts, duration |
| `analyse_failures` | Extracts failure evidence from reports; separates confirmed facts from possible causes |
| `detect_flaky_tests` | Tracks execution history and flags tests that flip between pass/fail, with sample-size caveats |

### MCP Resources (2)
- `testpilot://reports/latest` — latest test execution report (JSON)
- `testpilot://project/config` — project configuration

### MCP Prompts (1)
- `analyse_playwright_failures` — reusable template for systematic failure analysis (root cause, evidence, debugging steps, fixes, prevention)

### Evaluation Framework
A separate module that evaluates the MCP server itself:
- **Functional** (7 tests) — tools/resources/prompts discoverable and correct
- **Validation** (5 tests) — missing/invalid/wrong-type parameters rejected
- **Reliability** (5 tests) — repeated calls, error recovery, consistency
- **Security** (8 tests) — path traversal, command/SQL injection, XSS blocked
- **Performance** (7 tests) — response latency within thresholds
- **End-to-End** (10 tests) — complete workflows through the server

**Latest results: 42/42 tests passed (100%)** — reports generated as both JSON and Markdown under `evaluation/reports/`.

## 🏗️ Architecture

```mermaid
graph TB
    subgraph Client["MCP Client (Claude Code Desktop)"]
        UI[AI Assistant]
    end

    subgraph Server["TestPilot MCP Server (stdio transport)"]
        T[Tools<br/>list_tests · run_tests<br/>get_test_results<br/>analyse_failures<br/>detect_flaky_tests]
        R[Resources<br/>testpilot://reports/latest<br/>testpilot://project/config]
        P[Prompts<br/>analyse_playwright_failures]
        V[Validation & Security Layer]
        S[Services<br/>TestRunner · FailureAnalyser<br/>FlakyDetector]
    end

    subgraph Demo["Demo Test Project"]
        TF[Playwright Test Files<br/>test_*.test.ts/js]
        RP[JSON Reports<br/>reports/latest.json]
    end

    UI -- "JSON-RPC over stdio" --> Server
    T --> V
    T --> S
    S -- "spawns (exec)" --> TF
    S -- "reads/writes" --> RP
    R --> RP
```

**Data flow:** The MCP client spawns the server as a subprocess and communicates via JSON-RPC over stdio. Tool calls pass through input validation and security checks before reaching services, which run Playwright tests or parse reports. Diagnostic logging goes to stderr only (stdout is reserved for the protocol).

## 🛠️ Technology Stack

- **Runtime:** Node.js ≥ 18 (developed on v24.12.0)
- **Language:** TypeScript 5.3+ (ES2022, ES modules)
- **MCP:** `@modelcontextprotocol/sdk` v1.32 (official SDK)
- **Testing:** `@playwright/test` (demo suite)
- **Validation:** Zod schemas for tool inputs
- **Evaluation:** Custom black-box framework using the MCP client SDK

## 📁 Folder Structure

```
TestPilot-MCP/
├── src/
│   ├── server.ts           # Entry point: creates server, registers everything, stdio transport
│   ├── tools/              # 5 tool implementations (zod schemas + handlers)
│   ├── resources/          # 2 resource implementations
│   ├── prompts/            # 1 reusable prompt
│   ├── services/           # TestRunner, FailureAnalyser, FlakyDetector
│   └── utils/              # validation.ts, security.ts
├── test-project/           # Demo Playwright tests + JSON reports
├── evaluation/
│   ├── run-evaluation.ts   # Evaluation runner (connects as a real MCP client)
│   ├── analyze-results.ts  # Results analyzer (insights + recommendations)
│   ├── cases/              # Test cases: functional, validation, reliability, security, performance, end-to-end
│   └── reports/            # Generated JSON + Markdown reports
├── .claude/settings.json   # Claude Code MCP server configuration
├── tsconfig.json           # Server build config
└── tsconfig.evaluation.json # Evaluation build config
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js 18+ (`node --version`)
- npm (`npm --version`)
- Windows PowerShell (or any shell)

### Build

```powershell
cd TestPilot-MCP
npm install          # installs dependencies
npm run build        # compiles TypeScript to dist/
npx tsc -p tsconfig.evaluation.json   # compiles evaluation framework
```

### Run the server

```powershell
node dist/server.js
```

The server waits on stdio for an MCP client. Startup logs go to stderr:
```
[TestPilot MCP] Starting TestPilot MCP server...
[TestPilot MCP] Tools registered
[TestPilot MCP] Resources registered
[TestPilot MCP] Prompts registered
[TestPilot MCP] Server connected and ready. Waiting for MCP client...
```

### Connect to Claude Code Desktop

The included `.claude/settings.json` registers the server:

```json
{
  "mcpServers": {
    "testpilot": {
      "command": "node",
      "args": ["dist/server.js"],
      "cwd": "<absolute path to this project>",
      "transport": "stdio",
      "env": {}
    }
  }
}
```

Restart Claude Code in this project folder, then ask it things like *"list the available tests"* or *"get the latest test results"* — it will discover and invoke the tools.

### Run the evaluation framework

```powershell
node dist-eval/run-evaluation.js     # runs all 42 tests, writes JSON + Markdown reports
node dist-eval/analyze-results.js    # analyzes the latest report
```

## 📖 MCP Tool Documentation

### `list_tests`
- **Input:** none
- **Output:** list of available test file names from `test-project/`

### `run_tests`
- **Input:** `testName` (string, 10–100 chars, must start with `test_`)
- **Behavior:** validates the name, resolves the path inside the project directory (rejects `../` traversal), executes via Playwright, records the result

### `get_test_results`
- **Input:** none
- **Output:** latest run summary — total, passed, failed, skipped, duration, timestamp

### `analyse_failures`
- **Input:** `testName` (validated like `run_tests`)
- **Output:** confirmed causes vs. possible causes, debugging steps, suggested fixes, evidence — kept clearly separated

### `detect_flaky_tests`
- **Input:** none
- **Output:** tests with mixed pass/fail history, flakiness score, and an explicit sample-size limitation note

## 🔒 Security Considerations

- **Input validation** on every tool parameter (presence, type, length, format) via Zod + custom validators
- **Path traversal protection** — `../` / `..\` patterns rejected; resolved paths must stay inside the project root
- **No arbitrary shell execution** — only approved test files under `test-project/` can run
- **stdout hygiene** — all diagnostic logging goes to stderr; stdout carries only MCP protocol messages
- **No secrets exposure** — no environment variables or credentials are read or returned
- **Verified by tests** — the security suite actively attacks the server (traversal, injection, XSS) and all attacks are rejected

**Honest limitations:** the `testName` validation checks prefixes and lengths, and execution targets files inside `test-project/` only, but a hardened production deployment should add an allowlist of exact test names and run tests in a sandboxed environment.

## 📊 Evaluation Results (Actual, Measured)

From the latest run (`evaluation/reports/evaluation-2026-12-28T16-02-36-757Z`):

| Category | Tests | Passed | Pass Rate | Avg Time |
|----------|-------|--------|-----------|----------|
| Functional | 7 | 7 | 100% | 9ms |
| Validation | 5 | 5 | 100% | 3ms |
| Reliability | 5 | 5 | 100% | 10ms |
| Security | 8 | 8 | 100% | 5.6ms |
| Performance | 7 | 7 | 100% | 6ms |
| End-to-End | 10 | 10 | 100% | 5ms |
| **Total** | **42** | **42** | **100%** | — |

All numbers above come from the generated reports — no fabricated metrics.

## ⚠️ Known Limitations

1. **Demo tests don't hit a live app** — the included Playwright tests target `localhost:3000`; running them without a server yields connection failures (expected, demonstrates real execution).
2. **Flaky detection needs history** — accurate detection requires many runs; the tool reports sample size explicitly and refuses to over-claim.
3. **Single-process state** — test history is stored in JSON files; concurrent servers would race on writes.
4. **Windows path handling** — traversal checks cover `../` and `..\`, but a production system should use `path.resolve` + prefix comparison exclusively.
5. **Evaluation is black-box** — it exercises the protocol surface, not internal code paths.

## 🔮 Future Enhancements

- Real Playwright integration with headless CI execution and HTML/JSON report parsing
- History database (SQLite) for flaky-test analytics across runs
- Allowlist-based test execution
- LLM-as-a-judge module for output-quality evaluation (planned, optional)
- CI pipeline that runs the evaluation framework on every commit

## 📄 License

MIT — see [LICENSE](LICENSE)

## 🙏 Acknowledgments

Built with the [official MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk), [Playwright](https://playwright.dev), and TypeScript.