# ManishClaw

ManishClaw is an agentic AI command-line assistant for building, explaining, planning, reviewing, and scanning codebases. It uses a multi-agent workflow powered by OpenRouter-compatible LLM calls, filesystem tools, and optional email notifications for code changes.

## Features

- Agent mode for creating and modifying project files
- Ask mode for explaining code and answering project questions
- Plan mode for feature planning, code review, and vulnerability scanning
- Multi-agent orchestration with specialist agents
- Filesystem tool access for creating, reading, updating, deleting, and listing files
- OpenRouter model integration through the OpenAI-compatible SDK/client
- Nodemailer-based email notifications when agent mode changes files
- Interactive CLI launcher with terminal UI, spinners, summaries, and mode selection

## Tech Stack

- Node.js
- Commander for CLI commands
- OpenAI SDK with OpenRouter-compatible API configuration
- Nodemailer for SMTP email delivery
- Clack prompts for interactive input
- Chalk, gradient-string, boxen, ora, and wrap-ansi for terminal UI

## Project Structure

```text
bin/
  manishclaw.js              CLI entry point

src/
  agents/
    orchestrator.js          Routes work to specialist agents
    runner.js                Runs the model/tool loop

  commands/
    wakeup.js                Interactive launcher

  modes/
    agent.js                 Build/code mode
    ask.js                   Code explanation mode
    plan.js                  Planning, review, and security mode

  tools/
    filesystem.js            Filesystem tools exposed to agents
    sendEmailtool.js         Nodemailer email tool
    changeEmailNotifier.js   Detects changed files and sends notifications

  ui/
    display.js               CLI output helpers
    spinner.js               Spinner definitions

  utils/
    config.js                Environment/config loading
    text.js                  Model output cleanup
```

## How It Works

ManishClaw follows an agentic workflow:

1. The CLI receives a user request.
2. The orchestrator selects the correct mode or specialist agent.
3. The selected agent receives a system prompt, user prompt, and available tools.
4. The runner calls the configured OpenRouter model.
5. If the model requests a tool call, ManishClaw executes the local tool and sends the result back to the model.
6. The loop continues until the agent completes the task.

## Agents

The project includes these agent roles:

- OrchestratorAgent: routes requests to the correct workflow
- ArchitectAgent: designs project structure and scaffolds files
- CoderAgent: writes implementation code
- ExplainerAgent: explains code and answers questions
- PlannerAgent: creates implementation plans
- ReviewerAgent: reviews code quality and maintainability
- VulnScannerAgent: scans code for security risks
- SendEmailAgent: sends email through the Nodemailer tool

## Installation

Install dependencies:

```bash
npm install
```

Run the CLI:

```bash
npm start
```

Or run directly:

```bash
node bin/manishclaw.js
```

## Environment Variables

Create a `.env` file in the project root.

```env
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=openai/gpt-oss-120b

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_sender_gmail@gmail.com
SMTP_PASS=your_gmail_app_password
SMTP_FROM=your_sender_gmail@gmail.com
```

### OpenRouter

`OPENROUTER_API_KEY` is required for all AI features.

`OPENROUTER_MODEL` is optional. If it is not set, the app defaults to:

```text
openai/gpt-oss-120b
```

### Gmail SMTP

For Gmail, `SMTP_PASS` must be a Google App Password, not your normal Gmail password.

To create one:

1. Enable 2-Step Verification on the Gmail account.
2. Open Google Account settings.
3. Go to App passwords.
4. Generate an app password for Mail.
5. Use that generated password as `SMTP_PASS`.

## CLI Commands

Start the interactive launcher:

```bash
manishclaw wakeup
```

Run agent mode:

```bash
manishclaw agent "Build a todo app with React and Express"
```

Run agent mode against a specific directory:

```bash
manishclaw agent "Add authentication" --dir ./my-project
```

Ask a question about the codebase:

```bash
manishclaw ask "Explain how the orchestrator works"
```

Ask about one file:

```bash
manishclaw ask "Explain this file" --file src/agents/runner.js
```

Plan a feature:

```bash
manishclaw plan "Add OAuth login with GitHub"
```

Review the codebase:

```bash
manishclaw plan --review
```

Scan for vulnerabilities:

```bash
manishclaw plan --vuln
```

## Email Notifications

When agent mode runs, ManishClaw:

1. Takes a snapshot of the codebase before the agent starts.
2. Runs the agent workflow.
3. Takes another snapshot after the workflow finishes.
4. Detects created, updated, and deleted files.
5. Sends a summary email if files changed.

The default notification recipient is:

```text
developermanishr@gmail.com
```

You can override it with:

```env
CHANGE_EMAIL_TO=another_email@example.com
```

Disable code-change emails with:

```env
CHANGE_EMAIL_ENABLED=false
```

## Email Content

The email includes:

- Target directory
- Original request
- Created files
- Updated files
- Deleted files
- Agent summary

## Development

Run in watch mode:

```bash
npm run dev
```

Check a file for syntax errors:

```bash
node --check src/agents/runner.js
```

## Security Notes

- Do not commit `.env`.
- Do not share API keys or app passwords.
- Use Gmail App Passwords instead of normal Gmail passwords.
- Rotate credentials immediately if they are exposed.
- Review generated code before running it in production.

## Resume Summary

Built an agentic AI CLI with orchestrated specialist agents for code generation, code review, planning, vulnerability scanning, and project explanation. Integrated OpenRouter-compatible LLM calls, local filesystem tools, interactive CLI workflows, and Nodemailer-based email notifications for codebase changes.

## License

This project is currently private/unlicensed unless a license file is added.
