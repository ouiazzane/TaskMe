const nodemailer = require("nodemailer");

const sendEmail = async (options) => {
  // 1. Configurer le transporteur (Exemple avec Gmail)
  // Pour le test, tu peux utiliser Mailtrap ou ton propre Gmail avec "App Password"
  const transporter = nodemailer.createTransport({
    service: "gmail", // Ou 'hotmail', ou host SMTP
    auth: {
      user: process.env.EMAIL_USER, // Ton email (ex: taskme.app@gmail.com)
      pass: process.env.EMAIL_PASS, // Ton mot de passe d'application (Pas le mdp normal)
    },
  });

  // 2. Définir le message
  const message = {
    from: `TaskMe Support <${process.env.EMAIL_USER}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html || options.message
  };

  // 3. Envoyer
  await transporter.sendMail(message);
};

module.exports = sendEmail;
