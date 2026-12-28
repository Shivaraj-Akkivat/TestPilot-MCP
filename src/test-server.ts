#!/usr/bin/env node

/**
 * Test script for TestPilot MCP Server
 * This script tests the MCP tools by connecting to the server
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function testMCPServer() {
  console.log('🧪 Testing TestPilot MCP Server...\n');

  try {
    // Create a client
    const client = new Client({
      name: 'test-client',
      version: '1.0.0'
    });

    // Create transport that will spawn the server process
    const transport = new StdioClientTransport({
      command: 'node',
      args: ['dist/server.js'],
      cwd: process.cwd()
    });

    // Connect to the server
    await client.connect(transport);
    console.log('✅ Connected to MCP server\n');

    // Test 1: List available tools
    console.log('📋 Test 1: Listing available tools...');
    const tools = await client.listTools();
    console.log(`Found ${tools.tools.length} tools:`);
    tools.tools.forEach(tool => {
      console.log(`  - ${tool.name}: ${tool.description}`);
    });
    console.log();

    // Test 2: Call list_tests tool
    console.log('🔧 Test 2: Calling list_tests tool...');
    const listTestsResult = await client.callTool({
      name: 'list_tests',
      arguments: {}
    });
    console.log('Result:');
    console.log(await formatResult(listTestsResult));
    console.log();

    // Test 3: Call get_test_results tool
    console.log('🔧 Test 3: Calling get_test_results tool...');
    const resultsResult = await client.callTool({
      name: 'get_test_results',
      arguments: {}
    });
    console.log('Result:');
    console.log(await formatResult(resultsResult));
    console.log();

    // Test 4: Call detect_flaky_tests tool
    console.log('🔧 Test 4: Calling detect_flaky_tests tool...');
    const flakyResult = await client.callTool({
      name: 'detect_flaky_tests',
      arguments: {}
    });
    console.log('Result:');
    console.log(await formatResult(flakyResult));
    console.log();

    // Test 5: List available resources
    console.log('📚 Test 5: Listing available resources...');
    const resources = await client.listResources();
    console.log(`Found ${resources.resources.length} resources:`);
    resources.resources.forEach(resource => {
      console.log(`  - ${resource.name}: ${resource.uri}`);
    });
    console.log();

    // Test 6: List available prompts
    console.log('💬 Test 6: Listing available prompts...');
    const prompts = await client.listPrompts();
    console.log(`Found ${prompts.prompts.length} prompts:`);
    prompts.prompts.forEach(prompt => {
      console.log(`  - ${prompt.name}: ${prompt.description}`);
    });
    console.log();

    // Test 7: Call analyse_failures tool
    console.log('🔧 Test 7: Calling analyse_failures tool...');
    const analyseResult = await client.callTool({
      name: 'analyse_failures',
      arguments: { testName: 'test_login' }
    });
    console.log('Result:');
    console.log(await formatResult(analyseResult));
    console.log();

    // Close the connection
    await client.close();
    console.log('✅ All tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

async function formatResult(result: any): Promise<string> {
  try {
    if (result.content && result.content.length > 0) {
      const firstItem = result.content[0];
      if (firstItem.type === 'text') {
        return firstItem.text || 'No text content';
      } else if (firstItem.type === 'text/plain') {
        return firstItem.text || 'No text/plain content';
      } else {
        return JSON.stringify(firstItem, null, 2);
      }
    }
    return 'No content';
  } catch (error) {
    return `Error: ${error instanceof Error ? error.message : String(error)}`;
  }
}

testMCPServer().catch(console.error);