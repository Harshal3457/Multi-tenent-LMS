import os
import smtplib
from email.message import EmailMessage


def send_account_credentials(
    recipient_email: str,
    full_name: str,
    role: str,
    initial_password: str,
) -> None:
    """Send account login details using authenticated SMTP."""

    from app.core.config import settings

    smtp_host = settings.SMTP_HOST
    smtp_port = settings.SMTP_PORT
    smtp_username = settings.SMTP_USERNAME
    smtp_password = settings.SMTP_PASSWORD
    sender_email = settings.SMTP_FROM_EMAIL or smtp_username
    sender_name = settings.SMTP_FROM_NAME
    frontend_url = settings.FRONTEND_URL

    if not smtp_username or not smtp_password or not sender_email:
        raise RuntimeError(
            "SMTP is not configured. Check the backend environment variables."
        )

    role_name = role.capitalize()

    message = EmailMessage()
    message["Subject"] = f"Your CampusFlow {role_name} Account"
    message["From"] = f"{sender_name} <{sender_email}>"
    message["To"] = recipient_email

    message.set_content(
        f"""Hello {full_name},

Your CampusFlow {role_name} account has been created.

Login email: {recipient_email}
Initial password: {initial_password}

Login URL: {frontend_url}

Please sign in and change your initial password as soon as possible.

If you did not expect this account, please contact your campus administrator.

Regards,
CampusFlow Administration
"""
    )

    message.add_alternative(
        f"""
        <html>
          <body style="font-family: Arial, sans-serif; color: #1e293b;">
            <h2>Your CampusFlow account is ready</h2>
            <p>Hello {full_name},</p>
            <p>Your {role_name.lower()} account has been created successfully.</p>

            <div style="background:#f1f5f9; padding:16px; border-radius:8px;">
              <p><strong>Username:</strong> {recipient_email}</p>
              <p><strong>Initial password:</strong> {initial_password}</p>
              <p><strong>Account type:</strong> {role_name}</p>
            </div>

            <p>
              <a href="{frontend_url}"
                 style="background:#4f46e5;color:white;padding:12px 18px;
                        text-decoration:none;border-radius:6px;display:inline-block;">
                Sign in to CampusFlow
              </a>
            </p>

            <p>Please change your initial password after signing in.</p>
            <p>Regards,<br>CampusFlow Administration</p>
          </body>
        </html>
        """,
        subtype="html",
    )

    with smtplib.SMTP(smtp_host, smtp_port, timeout=20) as server:
        server.ehlo()
        server.starttls()
        server.ehlo()
        server.login(smtp_username, smtp_password)
        server.send_message(message)