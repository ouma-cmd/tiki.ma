<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Code de vérification Tiki.ma</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;padding:32px;">
                    <tr>
                        <td style="text-align:center;padding-bottom:20px;">
                            <div style="font-size:24px;font-weight:800;color:#111827;letter-spacing:-0.02em;">Tiki.ma</div>
                            <div style="font-size:13px;color:#64748b;margin-top:4px;">
                                {{ ($purpose ?? 'registration') === 'password_reset' ? 'Réinitialisation du mot de passe' : 'Vérification de votre adresse e-mail' }}
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="font-size:15px;line-height:1.6;color:#334155;">
                            Bonjour,<br><br>
                            @if(($purpose ?? 'registration') === 'password_reset')
                                Voici votre code de sécurité à 6 chiffres pour réinitialiser votre mot de passe sur <strong>Tiki.ma</strong> :
                            @else
                                Voici votre code de vérification à 6 chiffres pour finaliser la création de votre compte <strong>Tiki.ma</strong> :
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td align="center" style="padding:24px 0;">
                            <div style="display:inline-block;padding:14px 28px;background-color:#f1f5f9;border:1px solid #cbd5e1;border-radius:12px;font-size:32px;font-weight:800;letter-spacing:8px;color:#0f172a;">
                                {{ $code }}
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="font-size:13px;line-height:1.6;color:#64748b;">
                            Ce code est valable pendant <strong>{{ $expiresInMinutes }} minutes</strong>.<br>
                            Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet e-mail en toute sécurité.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
