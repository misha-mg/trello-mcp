#!/usr/bin/env node

// This script is used to start the MCP server for Cursor integration
import 'dotenv/config';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get the directory name using ES modules approach
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Path to the compiled server
const serverPath = join(__dirname, 'build', 'index.js');

// Check if environment variables are set
if (!process.env.TRELLO_API_KEY || !process.env.TRELLO_TOKEN || !process.env.TRELLO_BOARD_ID) {
  console.error('Error: Required environment variables are not set.');
  console.error(
    'Make sure TRELLO_API_KEY, TRELLO_TOKEN, and TRELLO_BOARD_ID are in your .env file.'
  );
  process.exit(1);
}

// Spawn the server process
const server = spawn('node', [serverPath], {
  stdio: ['pipe', 'pipe', 'pipe'],
});

// Handle server output
server.stdout.on('data', data => {
  // Don't log to stdout to avoid interfering with MCP protocol
  // Instead, log to stderr for debugging
  process.stderr.write(`Server stdout: ${data}`);
});

server.stderr.on('data', data => {
  process.stderr.write(`Server stderr: ${data}`);
});

server.on('close', code => {
  console.error(`Server process exited with code ${code}`);
});

// Handle process termination
process.on('SIGINT', () => {
  console.error('Received SIGINT, shutting down server...');
  server.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.error('Received SIGTERM, shutting down server...');
  server.kill('SIGTERM');
  process.exit(0);
});
