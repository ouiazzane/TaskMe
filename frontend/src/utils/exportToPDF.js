import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";

export const exportToPDF = (
  title,
  columns,
  data,
  fileName,
  summaryInfo = null
) => {
  const doc = new jsPDF();

  // --- 1. HEADER BRANDING ---
  doc.setFillColor(79, 70, 229); // Indigo 600
  doc.rect(0, 0, 15, 297, "F"); // Bande gauche

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(50, 50, 50);
  doc.text("TaskMe Enterprise", 25, 20);

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text("Rapport de Gestion & Audit", 25, 26);

  doc.text(`Date : ${format(new Date(), "dd/MM/yyyy à HH:mm:ss")}`, 150, 20);
  doc.text(`Réf : EXP-${Math.floor(Math.random() * 10000)}`, 150, 26);

  doc.setDrawColor(220, 220, 220);
  doc.line(25, 35, 190, 35);

  // --- 2. TITRE ---
  doc.setFontSize(16);
  doc.setTextColor(79, 70, 229);
  doc.text(title.toUpperCase(), 25, 50);

  let startY = 60;

  // --- 3. RÉSUMÉ STATISTIQUE (M-Centré) ---
  if (summaryInfo) {
    doc.setFontSize(11);
    doc.setTextColor(50, 50, 50);
    doc.text("SYNTHÈSE :", 25, startY);
    startY += 8;

    // Cadre Gris (Largeur 165mm)
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(25, startY, 165, 25, 3, 3, "FD");

    let currentX = 25; // Bdya mn l-issar
    const entries = Object.entries(summaryInfo);

    entries.forEach(([key, value]) => {
      // A. N-7ddo l-3rd (width) 3la 7sab smya dyal l-colonne
      let colWidth = 30; // Valeur par défaut
      const keyUpper = key.toUpperCase();

      if (keyUpper.includes("VALID") || keyUpper.includes("SUPPR")) {
        colWidth = 60; // Espace kbir bzaf l "Validations..."
      } else if (keyUpper.includes("REFUS") || keyUpper.includes("RETRAIT")) {
        colWidth = 40; // Espace moyen
      } else if (keyUpper.includes("PÉRIODE") || keyUpper.includes("ANNÉE")) {
        colWidth = 35; // Espace l Date
      } else {
        colWidth = 30; // Espace l "Total" ou autre
      }

      // B. N-lqaw l-WST (Centre) dyal had l-colonne
      const centerX = currentX + colWidth / 2;

      // C. Affichage du Titre (M-Centré)
      doc.setFont("helvetica", "normal");
      // Ila kan titre twil bzaf (Validations...), n-sghrou police chwiya (7) sinon (8)
      doc.setFontSize(colWidth > 50 ? 7 : 8);
      doc.setTextColor(100, 100, 100);
      doc.text(keyUpper, centerX, startY + 10, { align: "center" });

      // D. Affichage de la Valeur (M-Centré)
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(50, 50, 50);
      doc.text(String(value), centerX, startY + 18, { align: "center" });

      // E. N-doyzo l-cursseur l-colonne jayya
      currentX += colWidth;
    });

    startY += 35;
  }

  // --- 4. TABLEAU ---
  autoTable(doc, {
    startY: startY,
    head: [columns],
    body: data,
    theme: "grid",
    headStyles: {
      fillColor: [79, 70, 229],
      textColor: 255,
      fontStyle: "bold",
      halign: "center",
    },
    bodyStyles: { fontSize: 9, textColor: 50, cellPadding: 4 },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    margin: { left: 25 },
  });

  // --- 5. FOOTER ---
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `Document généré automatiquement par TaskMe - Page ${i} / ${pageCount}`,
      105,
      290,
      { align: "center" }
    );
  }

  doc.save(`${fileName}_${format(new Date(), "yyyyMMdd")}.pdf`);
};
