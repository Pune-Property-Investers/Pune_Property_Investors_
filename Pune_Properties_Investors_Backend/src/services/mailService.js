import nodemailer from "nodemailer";
import validator from "validator";

const DEFAULT_HR_EMAIL = "hr@punepropertyinvestor.com";
const DEFAULT_SMTP_HOST = "smtp.titan.email";

function getMailConfig() {
    const host = (process.env.SMTP_HOST || process.env.HR_SMTP_HOST || DEFAULT_SMTP_HOST).trim();
    const port = Number(process.env.SMTP_PORT || process.env.HR_SMTP_PORT) || 465;
    const secure = process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === "true" || process.env.SMTP_SECURE === "1"
        : port === 465;
    const user = (process.env.SMTP_USER || process.env.HR_SMTP_USER || DEFAULT_HR_EMAIL).trim();
    const pass = (process.env.SMTP_PASS || process.env.HR_SMTP_PASS || "").trim();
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
        ["Resume Link", application.resumeUrl || (typeof application.resume === "string" ? application.resume : "")],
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
        replyTo: application?.email && validator.isEmail(String(application.email).trim())
            ? String(application.email).trim()
            : undefined,
        subject: `New Career Application: ${subjectRole} - ${applicantName}`,
        text: textBody,
        html: htmlBody,
        attachments,
    });

    console.log(`[mailService] Career application #${application?.id} emailed to ${config.hrEmail} (messageId: ${info.messageId})`);

    // Send auto-generated acknowledgement email to the applicant
    const applicantEmail = String(application?.email || "").trim();
    if (applicantEmail && validator.isEmail(applicantEmail)) {
        const autoReplyHtml = `
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#ffffff;">
            <div style="background:#0f172a;color:#ffffff;padding:22px 24px;">
                <p style="margin:0 0 4px;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#d4af37;font-weight:700;">Pune Property Investors</p>
                <h2 style="margin:0;font-size:20px;">Application Received</h2>
            </div>
            <div style="padding:24px;color:#1e293b;font-size:14.5px;line-height:1.65;">
                <p style="margin-top:0;">Dear <strong>${escapeHtml(applicantName)}</strong>,</p>
                <p>Thank you for applying for the <strong>${escapeHtml(subjectRole)}</strong> position at <strong>Pune Property Investors</strong>.</p>
                <p>We have received your application and our HR team will review your profile and contact you shortly.</p>
                <div style="margin:18px 0;padding:14px 16px;background:#f8fafc;border-left:4px solid #0ea5e9;border-radius:6px;font-size:13.5px;">
                    <div><strong>Position Applied:</strong> ${escapeHtml(subjectRole)}</div>
                    ${application?.preferredBranch ? `<div><strong>Preferred Branch:</strong> ${escapeHtml(application.preferredBranch)}</div>` : ""}
                </div>
                <p style="margin-bottom:0;">Warm regards,<br/><strong>HR Team</strong><br/>Pune Property Investors<br/><a href="mailto:${escapeHtml(config.hrEmail)}" style="color:#0284c7;">${escapeHtml(config.hrEmail)}</a></p>
            </div>
        </div>`;

        await transporter.sendMail({
            from: `"Pune Property Investors HR" <${config.from}>`,
            to: applicantEmail,
            replyTo: config.hrEmail,
            subject: `Application Received — ${subjectRole} | Pune Property Investors`,
            text: `Dear ${applicantName},\n\nThank you for applying for the ${subjectRole} position at Pune Property Investors.\n\nWe have received your application and our HR team will review your profile and contact you shortly.\n\nWarm regards,\nHR Team\nPune Property Investors\n${config.hrEmail}`,
            html: autoReplyHtml,
        }).catch((err) => {
            console.error("[mailService] Failed to send applicant auto-reply:", err?.message || err);
        });
    }

    return { sent: true, messageId: info.messageId };
}
