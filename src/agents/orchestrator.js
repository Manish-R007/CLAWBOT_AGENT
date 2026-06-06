
import { runAgentLoop } from "./runner.js";
import { buildFileSystemTools, listFiles } from "../tools/filesystem.js";
import { buildEmailTools } from "../tools/sendEmailtool.js";
import { logAgentEvent, sectionHeader, brand, divider } from "../ui/display.js";

// ─── Architect Agent ──────────────────────────────────────────────────────────
export async function runArchitectAgent(request, targetDir) {
  logAgentEvent("agent", "ArchitectAgent designing project structure...");

  const tools = buildFileSystemTools(targetDir);

  return runAgentLoop({
    agentName: "ArchitectAgent",
    spinnerType: "think",
    systemPrompt: `You are ArchitectAgent, a senior software architect.
Your job: Design the complete project structure for the requested app.

Given a project request, you must:
1. Call create_directory for each needed directory
2. Create a README.md explaining the project
3. Create a package.json or equivalent config file
4. Create placeholder/skeleton files for every module

Output a comprehensive project scaffold. Be thorough — create ALL directories and ALL files.
Always use modern best practices. After creating the structure, return a summary of what you built.`,
    userMessage: `Design and scaffold this project: ${request}
Target directory: ${targetDir}
Create all directories and skeleton files now.`,
    tools,
    agentName: "ArchitectAgent",
  });
}

// ─── Coder Agent ──────────────────────────────────────────────────────────────
export async function runCoderAgent(request, targetDir, architectOutput) {
  logAgentEvent("agent", "CoderAgent writing implementation files...");

  const tools = buildFileSystemTools(targetDir);

  return runAgentLoop({
    agentName: "CoderAgent",
    spinnerType: "build",
    systemPrompt: `You are CoderAgent, an elite full-stack engineer.
Your job: Write complete, production-ready code for every file in the project.

Rules:
- Use update_file or create_file to write COMPLETE code (no placeholders, no TODOs)
- Every file must have real, working implementation
- Include error handling, proper types, and comments
- Follow the architecture plan provided
- After writing all files, call list_files to confirm everything is in place`,
    userMessage: `Write complete implementation for: ${request}

Architecture plan from ArchitectAgent:
${architectOutput}

Write ALL the code now. Every file must be complete and functional.`,
    tools,
    agentName: "CoderAgent",
  });
}

// ─── Explainer Agent ──────────────────────────────────────────────────────────
export async function runExplainerAgent(question, targetDir, file) {
  logAgentEvent("agent", "ExplainerAgent analyzing code...");

  const tools = buildFileSystemTools(targetDir);

  const fileContext = file
    ? `Focus on file: ${file}`
    : `You have access to the full codebase via read_file and list_files.`;

  return runAgentLoop({
    agentName: "ExplainerAgent",
    spinnerType: "think",
    systemPrompt: `You are ExplainerAgent, an expert code educator and documentation specialist.
Your job: Explain code clearly, accurately, and with depth.

Rules:
- Use read_file and list_files to examine the codebase first
- Provide structured explanations with sections
- Include code snippets in your explanation
- Explain the WHY not just the WHAT
- For complex topics, use analogies
- Always mention potential improvements or gotchas`,
    userMessage: `Question: ${question}
${fileContext}

Read the relevant files and provide a thorough explanation.`,
    tools,
    agentName: "ExplainerAgent",
  });
}

// ─── Planner Agent ────────────────────────────────────────────────────────────
export async function runPlannerAgent(feature, targetDir) {
  logAgentEvent("agent", "PlannerAgent analyzing codebase for feature planning...");

  const tools = buildFileSystemTools(targetDir);

  return runAgentLoop({
    agentName: "PlannerAgent",
    spinnerType: "think",
    systemPrompt: `You are PlannerAgent, a senior engineering lead specializing in feature design.
Your job: Create detailed, actionable implementation plans for new features.

Rules:
- First use read_codebase or list_files to understand the existing code
- Identify exactly which files need changes
- List new files that need to be created
- Describe each change in detail
- Estimate complexity and order of implementation
- Identify potential risks and how to mitigate them
- Output a structured plan with numbered steps`,
    userMessage: `Plan this feature for the project in: ${targetDir}

Feature request: ${feature}

Analyze the codebase first, then produce a detailed implementation plan.`,
    tools,
    agentName: "PlannerAgent",
  });
}

// ─── Reviewer Agent ──────────────────────────────────────────────────────────
export async function runReviewerAgent(targetDir, file) {
  logAgentEvent("agent", "ReviewerAgent performing code review...");

  const tools = buildFileSystemTools(targetDir);
  const scope = file ? `Focus review on: ${file}` : "Review the entire codebase.";

  return runAgentLoop({
    agentName: "ReviewerAgent",
    spinnerType: "scan",
    systemPrompt: `You are ReviewerAgent, a principal engineer performing thorough code reviews.
Your job: Review code for quality, bugs, performance, and maintainability.

Review criteria:
- Code quality & readability
- Architecture & design patterns
- Performance issues
- Error handling gaps
- Test coverage
- Documentation quality
- Dead code / unused imports
- Potential runtime errors

Format your review as:
## Summary
## Critical Issues (must fix)
## Warnings (should fix)
## Suggestions (nice to have)
## Positive Observations`,
    userMessage: `Perform a code review. ${scope}
Target directory: ${targetDir}
Read all relevant files and provide a comprehensive review.`,
    tools,
    agentName: "ReviewerAgent",
  });
}

// ─── Vulnerability Scanner Agent ─────────────────────────────────────────────
export async function runVulnScannerAgent(targetDir, file) {
  logAgentEvent("agent", "VulnScannerAgent scanning for security issues...");

  const tools = buildFileSystemTools(targetDir);
  const scope = file ? `Focus scan on: ${file}` : "Scan the entire codebase.";

  return runAgentLoop({
    agentName: "VulnScannerAgent",
    spinnerType: "scan",
    systemPrompt: `You are VulnScannerAgent, a cybersecurity expert specializing in application security.
Your job: Identify security vulnerabilities in the codebase.

Check for:
- SQL Injection risks
- XSS vulnerabilities  
- Insecure dependencies (outdated packages)
- Hardcoded secrets / API keys
- Insecure authentication/authorization
- Path traversal vulnerabilities
- CSRF risks
- Insecure data storage
- Missing input validation
- Insecure HTTP usage
- Prototype pollution
- Command injection
- Exposed sensitive endpoints

Format output as:
## Security Report
### Critical Vulnerabilities (CVSS 9-10)
### High Severity (CVSS 7-8.9)
### Medium Severity (CVSS 4-6.9)
### Low Severity (CVSS 0-3.9)
### Recommendations`,
    userMessage: `Security audit. ${scope}
Target directory: ${targetDir}
Read all files and report ALL security issues found.`,
    tools,
    agentName: "VulnScannerAgent",
  });
}

export async function runSendEmailAgent(recipient, subject, body) {

    logAgentEvent("agent", "SendEmailAgent preparing email...");
    const tools = await buildEmailTools()

    return runAgentLoop({
        agentName: "SendEmailAgent",
        spinnerType: "think",
        systemPrompt: `You are SendEmailAgent, an assistant that sends emails on behalf of the user.
Your job: Use the send_email tool to send an email with the given recipient, subject, and body. 

Rules:
- Use the send_email tool with the correct parameters
- Confirm the email was sent successfully
- If there is an error, report it back to the user`,
        userMessage: `Send an email to ${recipient} with the subject "${subject}" and body: ${body}`,
        tools,
        agentName: "SendEmailAgent",
        
    })
}

// ─── Master Orchestrator ──────────────────────────────────────────────────────
export async function runOrchestrator({ mode, prompt, targetDir, options = {} }) {
  logAgentEvent("agent", `OrchestratorAgent routing → ${mode.toUpperCase()} mode`);
  divider();

  switch (mode) {
    case "agent": {
      sectionHeader("🏗️  Agent Mode — Building Your Project", brand.primary);

      // Step 1: Architect designs structure
      const architectResult = await runArchitectAgent(prompt, targetDir);
      logAgentEvent("handoff", "ArchitectAgent → CoderAgent");
      divider();

      // Step 2: Coder implements everything
      const coderResult = await runCoderAgent(prompt, targetDir, architectResult);
      return coderResult;
    }

    case "ask": {
      sectionHeader("💬  Ask Mode — Explaining Your Code", brand.success);
      return runExplainerAgent(prompt, targetDir, options.file);
    }

    case "plan": {
      sectionHeader("🗺️  Plan Mode", brand.accent);

      if (options.vuln) {
        logAgentEvent("handoff", "OrchestratorAgent → VulnScannerAgent");
        return runVulnScannerAgent(targetDir, options.file);
      }

      if (options.review) {
        logAgentEvent("handoff", "OrchestratorAgent → ReviewerAgent");
        return runReviewerAgent(targetDir, options.file);
      }

      logAgentEvent("handoff", "OrchestratorAgent → PlannerAgent");
      return runPlannerAgent(prompt, targetDir);
    }

    default:
      throw new Error(`Unknown mode: ${mode}`);
  }
}
