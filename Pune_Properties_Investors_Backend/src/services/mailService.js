import nodemailer from "nodemailer";

const DEFAULT_HR_EMAIL = "hr@punepropertyinvestor.com";

function getMailConfig() {
    const host = (process.env.SMTP_HOST || "").trim();
    const port = Number(process.env.SMTP_PORT) || 465;
    const secure = process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === "true" || process.env.SMTP_SECURE === "1"
        : port === 465;
    const user = (process.env.SMTP_USER || "").trim();
    const pass = (process.env.SMTP_PASS || "").trim();
    const from = (process.env.SMTP_FROM || user || DEFAULT_HR_EMAIL).trim();
    const hrEmail = (process.env.CAREERS_HR_EMAIL || DEFAULT_HR_EMAIL).trim();

    return { host, port, secure, user, pass, from, hrEmail };
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function buildRows(application = {}) {
    const fields = [
        ["Application ID", application.id],
        ["Job Position", application.jobTitle || "General Career Application"],
        ["Full Name", application.name],
        ["Phone Number", application.phone],
        ["Email Address", application.email],
        ["Experience", application.experience],
        ["Gender", application.gender],
        ["Preferred Branch", application.preferredBranch],
        ["Resume File", application.resumeName || "Not attached"],
        ["Cover Note / Message", application.note],
        ["Source", application.source || "Website Careers"],
        ["UTM Source", application.utm_source],
        ["UTM Medium", application.utm_medium],
        ["UTM Campaign", application.utm_campaign],
        ["UTM Content", application.utm_content],
        ["Submitted At", application.createdAt],
    ];

    return fields.filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== "");
}

export async function sendCareerApplicationEmail(application, resumeFile = null) {
    const config = getMailConfig();

    if (!config.host || !config.user || !config.pass) {
        console.warn(
            `[mailService] SMTP is not configured (set SMTP_HOST, SMTP_USER, SMTP_PASS). Skipping email to ${config.hrEmail} for application #${application?.id}.`
        );
        return { sent: false, reason: "smtp_not_configured" };
    }

    const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
            user: config.user,
            pass: config.pass,
        },
    });

    const rows = buildRows(application);
    const subjectRole = application?.jobTitle || "General Career Application";
    const applicantName = application?.name || "New Applicant";

    const textBody = [
        `New Career Application Received`,
        `===============================`,
        ...rows.map(([label, val]) => `${label}: ${val}`),
    ].join("\n");

    const htmlRows = rows
        .map(
            ([label, val]) => `
            <tr>
                <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#334155;width:34%;vertical-align:top;">${escapeHtml(label)}</td>
                <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;white-space:pre-line;">${escapeHtml(val)}</td>
            </tr>`
        )
        .join("");

    const htmlBody = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#ffffff;">
        <div style="background:#0f172a;color:#ffffff;padding:20px 24px;">
            <p style="margin:0 0 4px;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#d4af37;font-weight:700;">Pune Property Investors • Careers</p>
            <h2 style="margin:0;font-size:20px;">New Career Application: ${escapeHtml(subjectRole)}</h2>
        </div>
        <div style="padding:20px 24px;">
            <p style="margin:0 0 16px;font-size:14px;color:#475569;">
                A candidate submitted the career form on the website.${resumeFile ? " Their resume is attached to this email." : ""}
            </p>
            <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;font-size:13.5px;">
                ${htmlRows}
            </table>
        </div>
        <div style="background:#f8fafc;padding:12px 24px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
            This application has also been saved in the Admin Panel under Careers.
        </div>
    </div>`;

    const attachments = [];
    if (resumeFile && resumeFile.buffer) {
        attachments.push({
            filename: resumeFile.originalname || "resume.pdf",
            content: resumeFile.buffer,
            contentType: resumeFile.mimetype || "application/octet-stream",
        });
    }

    const info = await transporter.sendMail({
        from: `"PPI Careers" <${config.from}>`,
        to: config.hrEmail,
        replyTo: application?.email || undefined,
        subject: `New Career Application: ${subjectRole} - ${applicantName}`,
        text: textBody,
        html: htmlBody,
        attachments,
    });

    console.log(`[mailService] Career application #${application?.id} emailed to ${config.hrEmail} (messageId: ${info.messageId})`);
    return { sent: true, messageId: info.messageId };
}
