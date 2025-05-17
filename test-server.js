#!/usr/bin/env node

// This script tests if the MCP server is working properly
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get the directory name using ES modules approach
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Path to the compiled server
const serverPath = join(__dirname, 'build', 'index.js');

console.log('Testing MCP server with Inspector...');
console.log('Server path:', serverPath);

// Run the inspector with the server as the argument
const inspector = spawn('npx', ['@modelcontextprotocol/inspector', 'node', serverPath], {
  stdio: 'inherit',
});

inspector.on('close', code => {
  console.log(`Inspector process exited with code ${code}`);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('Received SIGINT, shutting down...');
  inspector.kill('SIGINT');
  process.exit(0);
});

console.log('Press Ctrl+C to stop the test.');
