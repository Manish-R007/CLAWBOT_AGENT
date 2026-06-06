import nodemailer from 'nodemailer';

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export async function sendRealEmail(recipient, subject, body) {
    if (!recipient) {
        throw new Error("Missing email recipient. Set CHANGE_EMAIL_TO or EMAIL_TO.");
    }
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        throw new Error("Missing SMTP_USER or SMTP_PASS.");
    }

    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: process.env.SMTP_SECURE === "true" || false,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS?.replace(/\s/g, ""),
        },
    });

    try {
        const info = await transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: recipient,
            subject: subject,
            text: body,
            html: `<pre style="font-family: ui-monospace, SFMono-Regular, Consolas, monospace; white-space: pre-wrap;">${escapeHtml(body)}</pre>`,
        });

        console.log("Message sent: %s", info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (err) {
        console.error("Error while sending mail:", err);
        throw err;
    }
}


export async function buildEmailTools() {
    return [
        {
            name: "send_email",
            description: "Send an email to the given recipient with the given subject and body",
            parameters: {
                type: "object",
                properties: {
                    recipient: { type: "string", description: "Email address of the recipient" },
                    subject: { type: "string", description: "Subject of the email" },
                    body: { type: "string", description: "Body content of the email" },
                },
                required: ["recipient", "subject", "body"],
            },
            execute: async ({ recipient, subject, body }) => {
                const result = await sendRealEmail(recipient, subject, body);
                return JSON.stringify(result);
            }
        }
    ]
}
