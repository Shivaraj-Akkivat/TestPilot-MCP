#!/usr/bin/env node

/**
 * TestPilot MCP Server - Main Entry Point
 *
 * This server provides tools, resources, and prompts for
 * AI-powered Playwright automation testing and evaluation.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerTools } from './tools/index.js';
import { registerResources } from './resources/index.js';
import { registerPrompts } from './prompts/index.js';

// Log to stderr, never stdout (stdout is reserved for MCP protocol)
function log(message: string): void {
  console.error(`[TestPilot MCP] ${message}`);
}

async function main(): Promise<void> {
  log('Starting TestPilot MCP server...');

  // Create the MCP server instance
  const server = new McpServer({
    name: 'testpilot-mcp',
    version: '1.0.0',
  });

  // Register all tools
  registerTools(server);
  log('Tools registered');

  // Register all resources
  registerResources(server);
  log('Resources registered');

  // Register all prompts
  registerPrompts(server);
  log('Prompts registered');

  // Create stdio transport (communicates via stdin/stdout)
  const transport = new StdioServerTransport();

  // Connect the server to the transport
  await server.connect(transport);

  log('Server connected and ready. Waiting for MCP client...');
}

// Handle errors gracefully
main().catch((error) => {
  log(`Fatal error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});