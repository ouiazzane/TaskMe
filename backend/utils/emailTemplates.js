const LOGO_URL = "https://i.postimg.cc/NFMsFK3S/Logo.jpg";
const getWelcomeTemplate = (nom, email, password, frontendUrl) => {
  const loginUrl = `${frontendUrl}/login`;
  return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
        <div style="background-color: #4f46e5; padding: 30px; text-align: center;">
        <img src="${LOGO_URL}" alt="TaskMe Logo" style="width: 80px; margin-bottom: 15px; border-radius: 12px; background: white; padding: 5px;">
            <h1 style="color: white; margin: 0; font-size: 28px; letter-spacing: 2px;">TASKME</h1>
            <p style="color: #c7d2fe; margin-top: 5px;">Enterprise Audit Solutions</p>
        </div>
        <div style="padding: 40px; background-color: white;">
            <h2 style="color: #1e293b; margin-top: 0;">Bienvenue, ${nom} !</h2>
            <p style="color: #475569; line-height: 1.6;">Votre compte administrateur a été configuré avec succès. Vous pouvez désormais accéder à la plateforme pour gérer vos missions et vos équipes.</p>
            
            <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; margin: 25px 0; border: 1px dashed #cbd5e1;">
                <p style="margin: 0; color: #64748b; font-size: 14px;">Identifiants de connexion :</p>
                <p style="margin: 10px 0 5px 0; color: #1e293b;"><strong>Email :</strong> ${email}</p>
                <p style="margin: 0; color: #1e293b;"><strong>Mot de passe :</strong> <span style="background: #e0e7ff; padding: 2px 6px; border-radius: 4px; color: #4338ca; font-family: monospace;">${password}</span></p>
            </div>

            <div style="text-align: center; margin-top: 30px;">
                <a href="${loginUrl}" style="background-color: #4f46e5; color: white; padding: 14px 30px; border-radius: 10px; text-decoration: none; font-weight: bold; display: inline-block; box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.4);">
                    Activer mon compte
                </a>
            </div>
            
            <p style="color: #94a3b8; font-size: 12px; margin-top: 40px; text-align: center; border-top: 1px solid #f1f5f9; pt-20">
                Par mesure de sécurité, il vous sera demandé de modifier ce mot de passe lors de votre première connexion.
            </p>
        </div>
    </div>
    `;
};

const getAuditorWelcomeTemplate = (nom, email, password, role, frontendUrl) => {
  const loginUrl = `${frontendUrl}/login`;
  return `
    <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #f1f5f9; border-radius: 24px; overflow: hidden; shadow: 0 10px 15px -3px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #6366f1 0%, #4338ca 100%); padding: 40px; text-align: center;">
        <img src="${LOGO_URL}" alt="TaskMe Logo" style="width: 80px; margin-bottom: 15px; border-radius: 12px; background: white; padding: 5px;">
            <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 800; text-transform: uppercase; letter-spacing: 3px;">TASKME</h1>
            <div style="height: 2px; width: 40px; background: rgba(255,255,255,0.3); margin: 15px auto;"></div>
            <p style="color: #e0e7ff; margin: 0; font-size: 14px;">Bienvenue dans l'équipe d'audit</p>
        </div>
        
        <div style="padding: 40px; background-color: white; color: #1e293b;">
            <h2 style="font-size: 20px; color: #0f172a;">Bonjour ${nom},</h2>
            <p style="line-height: 1.6; color: #64748b;">L'administrateur vous a ajouté à la plateforme <b>TaskMe</b> en tant que <strong>${role}</strong>. Vous pouvez désormais consulter vos missions et collaborer avec l'équipe.</p>
            
            <div style="margin: 30px 0; padding: 25px; background-color: #f8fafc; border-radius: 16px; border: 1px solid #e2e8f0;">
                <p style="margin: 0 0 15px 0; color: #94a3b8; font-size: 12px; font-weight: bold; uppercase">Vos Identifiants Provisoires</p>
                <div style="margin-bottom: 10px;">
                    <span style="color: #64748b; width: 80px; display: inline-block;">E-mail :</span>
                    <strong style="color: #1e293b;">${email}</strong>
                </div>
                <div>
                    <span style="color: #64748b; width: 80px; display: inline-block;">Password :</span>
                    <code style="background: #eef2ff; color: #4f46e5; padding: 4px 8px; border-radius: 6px; font-weight: bold;">${password}</code>
                </div>
            </div>

            <div style="text-align: center; margin: 35px 0;">
                <a href="${loginUrl} style="background-color: #4f46e5; color: white; padding: 16px 35px; border-radius: 12px; text-decoration: none; font-weight: bold; display: inline-block;">
                    Se connecter à mon espace
                </a>
            </div>

            <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 15px; margin-top: 30px;">
                <p style="margin: 0; color: #92400e; font-size: 13px;">
                    <strong>⚠️ Sécurité :</strong> Il vous sera demandé de choisir un nouveau mot de passe lors de votre première connexion.
                </p>
            </div>
        </div>

        <div s${new Date().getFullYear()} TaskMe Enterprise • Système de gestion d'audit sécurisé
        </div>
    </div>
    `;
};

// --- 2. 🔥 قالب تغيير الدور (Role Change) ---
const getRoleChangeTemplate = (nom, oldRole, newRole, frontendUrl) => {
  const loginUrl = `${frontendUrl}/login`;
  return `
    <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #f1f5f9; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);">
        <div style="background: #4f46e5; padding: 30px; text-align: center;">
        <img src="${LOGO_URL}" alt="TaskMe Logo" style="width: 80px; margin-bottom: 15px; border-radius: 12px; background: white; padding: 5px;">
            <h1 style="color: white; margin: 0; font-size: 20px; letter-spacing: 2px;">TASKME</h1>
            <p style="color: #e0e7ff; margin: 5px 0 0 0;">Mise à jour de profil</p>
        </div>
        <div style="padding: 40px; background: white;">
            <h2 style="color: #1e293b;">Félicitations, ${nom} !</h2>
            <p style="color: #64748b;">Votre rôle sur la plateforme a été mis à jour par l'administrateur.</p>
            <div style="margin: 25px 0; padding: 20px; background: #f8fafc; border-radius: 12px; text-align: center;">
                <span style="color: #94a3b8; text-decoration: line-through; font-size: 14px;">${oldRole}</span>
                <span style="margin: 0 15px; color: #4f46e5; font-weight: bold;">→</span>
                <span style="color: #1e293b; font-weight: 800; font-size: 18px; background: #e0e7ff; padding: 5px 15px; border-radius: 8px;">${newRole}</span>
            </div>
            <p style="color: #64748b;">Vous bénéficiez désormais de nouvelles permissions correspondant à votre nouveau statut.</p>
            <div style="text-align: center; margin-top: 30px;">
                <a href="${loginUrl}" style="background: #4f46e5; color: white; padding: 12px 30px; border-radius: 10px; text-decoration: none; font-weight: bold; display: inline-block;">Accéder à mon espace</a>
            </div>
        </div>
    </div>`;
};

// --- 3. 🔥 قالب تعيين مهمة جديدة (Assignment / Delegation) ---
// backend/utils/emailTemplates.js

const getAssignmentTemplate = (
  nom,
  taskTitle,
  lieu,
  date,
  heure,
  frontendUrl,
  justification,
  isDelegation = false
) => {
  const loginUrl = `${frontendUrl}/tasks`;
  return `
    <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #f1f5f9; border-radius: 24px; overflow: hidden;">
        <div style="background: ${
          isDelegation ? "#f59e0b" : "#4f46e5"
        }; padding: 30px; text-align: center;">
        <img src="${LOGO_URL}" alt="TaskMe Logo" style="width: 80px; margin-bottom: 15px; border-radius: 12px; background: white; padding: 5px;">
            <h1 style="color: white; margin: 0; font-size: 20px;">TASKME MISSIONS</h1>
        </div>
        <div style="padding: 40px; background: white;">
            <h2 style="color: #1e293b;">${
              isDelegation
                ? "🔄 Délégation de mission"
                : "📅 Nouvelle mission affectée"
            }</h2>
            <p style="color: #64748b;">Bonjour <b>${nom}</b>, vous avez été désigné pour la mission suivante :</p>
            
            <div style="margin: 20px 0; padding: 20px; background: #f8fafc; border-radius: 16px; border-left: 5px solid ${
              isDelegation ? "#f59e0b" : "#4f46e5"
            };">
                <h3 style="margin: 0 0 10px 0; color: #1e293b;">${taskTitle}</h3>
                <p style="margin: 5px 0; color: #64748b; font-size: 14px;">📍 <b>Lieu :</b> ${lieu}</p>
                <p style="margin: 5px 0; color: #64748b; font-size: 14px;">📅 <b>Date :</b> ${date}</p>
                <p style="margin: 5px 0; color: #64748b; font-size: 14px;">⏰ <b>Heure :</b> ${heure}</p>
            </div>

            <!-- 🔥 NOUVELLE SECTION : JUSTIFICATION / RAPPORT 🔥 -->
            <div style="margin: 20px 0; padding: 20px; background: #f0f4ff; border-radius: 12px; border: 1px solid #e0e7ff;">
                <p style="margin: 0 0 10px 0; color: #4338ca; font-size: 12px; font-weight: bold; text-transform: uppercase;">Pourquoi vous ? (Justification)</p>
                <div style="color: #1e293b; font-size: 14px; line-height: 1.5; font-style: italic;">
                    ${justification.replace(/\n/g, "<br>")}
                </div>
            </div>

            <div style="background: #fff7ed; border: 1px solid #ffedd5; padding: 15px; border-radius: 12px; margin-bottom: 25px;">
                <p style="margin: 0; color: #9a3412; font-size: 13px; font-weight: bold; text-align: center;">
                    ⚠️ Action requise : Réponse attendue sous 24 heures.
                </p>
            </div>

            <div style="text-align: center;">
                <a href="${loginUrl}" style="background: #1e293b; color: white; padding: 14px 30px; border-radius: 10px; text-decoration: none; font-weight: bold; display: inline-block;">Consulter et Répondre</a>
            </div>
        </div>
    </div>`;
};

// --- 4. 🔥 قالب إعلان مهمة جديدة للإدمن (New Task Created) ---
const getNewTaskAlertTemplate = (adminNom, taskTitle, creatorNom) => {
  return `
    <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #f1f5f9; border-radius: 24px; overflow: hidden;">
        <div style="background: #1e293b; padding: 20px; text-align: center;">
        <img src="${LOGO_URL}" alt="TaskMe Logo" style="width: 80px; margin-bottom: 15px; border-radius: 12px; background: white; padding: 5px;">
            <h1 style="color: white; margin: 0; font-size: 18px;">TASKME NOTIFICATION</h1>
        </div>
        <div style="padding: 30px; background: white;">
            <p style="color: #64748b;">Bonjour <b>${adminNom}</b>,</p>
            <p style="color: #1e293b;">Une nouvelle mission vient d'être crée dans le système par <b>${creatorNom}</b> :</p>
            <div style="padding: 15px; background: #f1f5f9; border-radius: 10px; margin: 20px 0; font-weight: bold; color: #4f46e5;">
                "${taskTitle}"
            </div>
            <p style="color: #64748b; font-size: 13px;">Vous pouvez maintenant procéder à l'affectation des auditeurs via l'assistant IA.</p>
        </div>
    </div>`;
};

const getAutoStatusTemplate = (
  nom,
  taskTitle,
  status,
  frontendUrl,
  isDelegation = false
) => {
  const loginUrl = `${frontendUrl}/tasks`;
  const isAccept = status === "Accepté";
  const mainColor = isAccept ? "#10b981" : "#ef4444"; // Khder l Accept, 7mer l Refus
  const statusText = isAccept ? "Acceptation Automatique" : "Refus Automatique";

  return `
    <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #f1f5f9; border-radius: 24px; overflow: hidden; background-color: #ffffff;">
        <div style="background: ${mainColor}; padding: 30px; text-align: center;">
        <img src="${LOGO_URL}" alt="TaskMe Logo" style="width: 80px; margin-bottom: 15px; border-radius: 12px; background: white; padding: 5px;">
            <h1 style="color: white; margin: 0; font-size: 20px; letter-spacing: 2px;">TASKME SYSTEM</h1>
            <p style="color: rgba(255,255,255,0.8); margin-top: 5px;">Mise à jour automatique par le système</p>
        </div>

        <div style="padding: 40px; color: #1e293b;">
            <h2 style="color: #0f172a; margin-top: 0;">Bonjour ${nom},</h2>
            <p style="color: #64748b; font-size: 16px; line-height: 1.6;">
                Le délai de réponse réglementaire (24h) est dépassé pour la mission suivante :
            </p>
            
            <div style="margin: 25px 0; padding: 25px; background-color: #f8fafc; border-radius: 16px; border-left: 5px solid ${mainColor};">
                <h3 style="margin: 0 0 5px 0; color: #1e293b;">${taskTitle}</h3>
                <p style="margin: 0; color: ${mainColor}; font-weight: bold; font-size: 14px;">Statut : ${statusText}</p>
            </div>

            <div style="background: #f1f5f9; padding: 15px; border-radius: 12px; margin-bottom: 25px; border: 1px dashed #cbd5e1;">
                <p style="margin: 0; color: #475569; font-size: 13px;">
                    <b>💡 Info système :</b> ${
                      isAccept
                        ? "N'ayant reçu aucune réponse de votre part, la tâche a été validée d'office."
                        : "Le délai de confirmation de la délégation a expiré sans réponse du délégué."
                    }
                </p>
            </div>

            <div style="text-align: center;">
                <a href="${loginUrl}" style="background-color: #1e293b; color: white; padding: 12px 30px; border-radius: 10px; text-decoration: none; font-weight: bold; display: inline-block;">Accéder à mes missions</a>
            </div>
        </div>

        <div style="background-color: #f8fafc; padding: 20px; text-align: center; color: #94a3b8; font-size: 11px;">
            Ceci est une notification automatique. Merci de ne pas répondre à cet e-mail.
        </div>
    </div>
    `;
};

const getPasswordResetTemplate = (nom, resetUrl) => {
  return `
    <div style="background-color: #f9fafb; padding: 50px 0; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);">
        
        <!-- Header -->
        <tr>
          <td style="background-color: #1e1b4b; padding: 40px 0; text-align: center;">
            <img src="https://i.postimg.cc/NFMsFK3S/Logo.jpg" alt="TaskMe" style="width: 60px; border-radius: 12px; margin-bottom: 10px;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 4px;">TASKME</h1>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding: 50px 40px;">
            <h2 style="color: #111827; margin: 0 0 20px 0; font-size: 22px; font-weight: 700;">Réinitialisation du mot de passe</h2>
            <p style="color: #4b5563; font-size: 16px; line-height: 24px; margin-bottom: 30px;">
              Bonjour <strong>${nom}</strong>,<br><br>
              Nous avons reçu une demande de réinitialisation de mot de passe pour votre compte professionnel. Cliquez sur le bouton ci-dessous pour sécuriser votre accès.
            </p>

            <!-- Action Button -->
            <table border="0" cellpadding="0" cellspacing="0" width="100%">
              <tr>
                <td align="center" style="padding: 10px 0 30px 0;">
                  <a href="${resetUrl}" style="background-color: #4f46e5; color: #ffffff; padding: 18px 35px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 16px; display: inline-block;">
                    Changer mon mot de passe
                  </a>
                </td>
              </tr>
            </table>

            <!-- Security Note -->
            <div style="background-color: #f3f4f6; border-radius: 12px; padding: 20px; border-left: 4px solid #4f46e5;">
              <p style="margin: 0; color: #374151; font-size: 14px; line-height: 20px;">
                <strong>Note de sécurité :</strong> Ce lien expirera automatiquement dans 10 minutes. Si vous n'avez pas demandé ce changement, vous pouvez ignorer cet e-mail.
              </p>
            </div>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              TaskMe Enterprise Services • © ${new Date().getFullYear()}
            </p>
            <p style="color: #9ca3af; font-size: 12px; margin: 5px 0 0 0;">
              Ceci est un message automatique, merci de ne pas y répondre.
            </p>
          </td>
        </tr>
      </table>
    </div>
  `;
};

module.exports = {
  getWelcomeTemplate,
  getAuditorWelcomeTemplate,
  getRoleChangeTemplate,
  getAssignmentTemplate,
  getNewTaskAlertTemplate,
  getAutoStatusTemplate,
  getPasswordResetTemplate,
};
