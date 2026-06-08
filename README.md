# ManishClaw

> **Agentic AI CLI** — Agent, Ask, and Plan modes powered by OpenAI Agents SDK + OpenRouter

A powerful command-line interface for agentic AI workflows. Leverage LLMs with MCP tools, structured prompting, and intelligent agent orchestration for software development, code generation, and project management tasks.

## ✨ Features

- **🤖 Agent Mode** — Autonomous agents with tool access (filesystem, email) that iterate until completion
- **❓ Ask Mode** — Single-turn LLM queries with contextual codebase awareness
- **📋 Plan Mode** — Structured task planning and breakdown from requirements
- **🔌 MCP Integration** — Model Context Protocol servers for filesystem and email tools with human approval gates
- **🌍 Multi-Model Support** — OpenRouter integration for flexible LLM provider selection
- **💻 Rich CLI UX** — Spinners, gradients, colored output, and interactive prompts
- **⚡ Streaming** — Real-time agent iteration and response streaming

## Tech Stack

- **Runtime**: Node.js 18+
- **LLM Framework**: OpenAI Agents SDK
- **LLM Provider**: OpenRouter (OpenAI-compatible API)
- **Tool Protocol**: Model Context Protocol (MCP)
- **CLI Framework**: Commander.js
- **UI/UX**: @clack/prompts, chalk, ora, gradient-string, boxen
- **Email**: Nodemailer
- **Config**: dotenv
- **Validation**: Zod

## Installation

### Prerequisites
- Node.js 18.0.0 or higher
- OpenRouter API key (free tier available)

### Setup

```bash
# Clone the repository
git clone https://github.com/manishclaw/clawbot.git
cd clawbot

# Install dependencies
npm install

# Create environment configuration
cp .env.example .env
# Edit .env with your API key and preferences
```

## Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# OpenRouter API Configuration
OPENROUTER_API_KEY=your_api_key_here
OPENROUTER_MODEL=gemma-4-31b-it:free  # or any OpenRouter model

# Application Settings
APP_NAME=ManishClaw
APP_URL=https://github.com/manishclaw
```

Or place `.manishclaw/.env` in your home directory for global configuration.

## Usage

### Running the CLI

```bash
# Start interactive mode
npm start

# Watch mode (auto-reload on file changes)
npm run dev

# Run with specific command
node bin/manishclaw.js [options]
```

### Modes

#### Agent Mode
Autonomous agent that takes a request, iterates with available tools, and completes tasks:

```bash
manishclaw agent "Create a React component library with TypeScript"
```

The agent will:
- Design project structure
- Create directories and skeleton files
- Use MCP tools for filesystem operations
- Request human approval for sensitive actions
- Iterate until task completion

#### Ask Mode
Get direct answers from an LLM with codebase context:

```bash
manishclaw ask "How do I set up authentication in this project?"
```

#### Plan Mode
Break down requirements into actionable tasks:

```bash
manishclaw plan "Build a user authentication system with JWT"
```

## Project Structure

```
clawbot/
├── bin/
│   └── manishclaw.js          # Entry point
├── src/
│   ├── agents/
│   │   ├── orchestrator.js    # Multi-agent coordination
│   │   ├── runner.js          # Agent loop with retries
│   │   └── sdkRuntime.js      # OpenAI Agents SDK runtime
│   ├── commands/
│   │   └── wakeup.js          # CLI commands
│   ├── mcp/
│   │   ├── client.js          # MCP client with tool routing
│   │   └── server.js          # MCP servers (filesystem, email)
│   ├── modes/
│   │   ├── agent.js           # Agent mode implementation
│   │   ├── ask.js             # Ask mode implementation
│   │   └── plan.js            # Plan mode implementation
│   ├── tools/
│   │   ├── changeEmailNotifier.js  # Codebase change notifications
│   │   ├── filesystem.js           # File operations
│   │   └── sendEmailtool.js        # Email sending
│   ├── ui/
│   │   ├── display.js         # CLI output formatting
│   │   └── spinner.js         # Spinner animations
│   └── utils/
│       ├── config.js          # Configuration loading
│       └── text.js            # Text utilities
├── .env                       # Environment variables
├── .gitignore
├── package.json
└── README.md
```

## Development

### Available Scripts

```bash
npm start      # Run the CLI
npm run dev    # Run with watch mode
npm run setup  # Initialize setup
```

### MCP Servers

The project runs two MCP servers:

1. **Filesystem Server** — Read/write files and directories with human approval
2. **Email Server** — Send emails via Nodemailer with approval gates

Human approval is required for:
- Creating/updating/deleting files
- Sending emails

## Security Considerations

- ✅ Sensitive tool calls require human approval
- ✅ Environment variables stored securely (not committed)
- ✅ API keys never logged
- ✅ Transient error handling with backoff retry logic

## Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT

## Author

**Manish Claw** — [GitHub](https://github.com/manishclaw)

## Support

For issues, questions, or feature requests, please open an issue on GitHub.
