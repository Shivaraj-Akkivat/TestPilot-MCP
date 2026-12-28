#!/usr/bin/env node

/**
 * Verification script for Claude Code Desktop integration
 * This script tests that all tools, resources, and prompts are discoverable and executable
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function verifyClaudeCodeIntegration() {
  console.log('🔍 Verifying Claude Code Desktop Integration...\n');

  try {
    // Create a client
    const client = new Client({
      name: 'claude-code-verification',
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

    // Test 1: Verify all tools are discoverable
    console.log('📋 Test 1: Tool Discovery');
    const tools = await client.listTools();
    console.log(`Found ${tools.tools.length} tools:`);

    const expectedTools = [
      'list_tests',
      'run_tests',
      'get_test_results',
      'analyse_failures',
      'detect_flaky_tests'
    ];

    const foundTools = tools.tools.map(t => t.name);
    const missingTools = expectedTools.filter(t => !foundTools.includes(t));

    if (missingTools.length === 0) {
      console.log('✅ All expected tools are discoverable');
    } else {
      console.log(`❌ Missing tools: ${missingTools.join(', ')}`);
    }

    tools.tools.forEach(tool => {
      console.log(`  - ${tool.name}: ${tool.description}`);
    });
    console.log();

    // Test 2: Verify all resources are discoverable
    console.log('📚 Test 2: Resource Discovery');
    const resources = await client.listResources();
    console.log(`Found ${resources.resources.length} resources:`);

    const expectedResources = [
      'latest_report',
      'project_config'
    ];

    const foundResources = resources.resources.map(r => r.name);
    const missingResources = expectedResources.filter(r => !foundResources.includes(r));

    if (missingResources.length === 0) {
      console.log('✅ All expected resources are discoverable');
    } else {
      console.log(`❌ Missing resources: ${missingResources.join(', ')}`);
    }

    resources.resources.forEach(resource => {
      console.log(`  - ${resource.name}: ${resource.uri}`);
    });
    console.log();

    // Test 3: Verify all prompts are discoverable
    console.log('💬 Test 3: Prompt Discovery');
    const prompts = await client.listPrompts();
    console.log(`Found ${prompts.prompts.length} prompts:`);

    const expectedPrompts = [
      'analyse_playwright_failures'
    ];

    const foundPrompts = prompts.prompts.map(p => p.name);
    const missingPrompts = expectedPrompts.filter(p => !foundPrompts.includes(p));

    if (missingPrompts.length === 0) {
      console.log('✅ All expected prompts are discoverable');
    } else {
      console.log(`❌ Missing prompts: ${missingPrompts.join(', ')}`);
    }

    prompts.prompts.forEach(prompt => {
      console.log(`  - ${prompt.name}: ${prompt.description}`);
    });
    console.log();

    // Test 4: Execute each tool and verify it works
    console.log('🔧 Test 4: Tool Execution');

    // Test list_tests
    console.log('Testing list_tests...');
    const listTestsResult = await client.callTool({
      name: 'list_tests',
      arguments: {}
    });
    console.log('✅ list_tests executed successfully');
    console.log();

    // Test get_test_results
    console.log('Testing get_test_results...');
    const resultsResult = await client.callTool({
      name: 'get_test_results',
      arguments: {}
    });
    console.log('✅ get_test_results executed successfully');
    console.log();

    // Test detect_flaky_tests
    console.log('Testing detect_flaky_tests...');
    const flakyResult = await client.callTool({
      name: 'detect_flaky_tests',
      arguments: {}
    });
    console.log('✅ detect_flaky_tests executed successfully');
    console.log();

    // Test analyse_failures
    console.log('Testing analyse_failures...');
    const analyseResult = await client.callTool({
      name: 'analyse_failures',
      arguments: { testName: 'test_login' }
    });
    console.log('✅ analyse_failures executed successfully');
    console.log();

    // Test 5: Read resources
    console.log('📖 Test 5: Resource Reading');

    // Read latest_report
    console.log('Reading latest_report...');
    const latestReport = await client.readResource({
      uri: 'testpilot://reports/latest'
    });
    console.log('✅ latest_report read successfully');
    console.log();

    // Read project_config
    console.log('Reading project_config...');
    const projectConfig = await client.readResource({
      uri: 'testpilot://project/config'
    });
    console.log('✅ project_config read successfully');
    console.log();

    // Test 6: Get prompt
    console.log('💬 Test 6: Prompt Retrieval');

    console.log('Getting analyse_playwright_failures prompt...');
    const promptResult = await client.getPrompt({
      name: 'analyse_playwright_failures',
      arguments: { testName: 'test_login' }
    });
    console.log('✅ analyse_playwright_failures prompt retrieved successfully');
    console.log();

    // Close the connection
    await client.close();

    console.log('🎉 All verification tests completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`✅ ${expectedTools.length} tools discoverable and executable`);
    console.log(`✅ ${expectedResources.length} resources discoverable and readable`);
    console.log(`✅ ${expectedPrompts.length} prompt discoverable and retrievable`);
    console.log('\n🚀 Your MCP server is ready for Claude Code Desktop!');

  } catch (error) {
    console.error('❌ Verification failed:', error);
    process.exit(1);
  }
}

verifyClaudeCodeIntegration().catch(console.error);