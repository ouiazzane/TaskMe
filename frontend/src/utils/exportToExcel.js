import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import { format } from "date-fns";

/**
 * @param {Array} data - Les données brutes (JSON)
 * @param {Array} columns - Définition des colonnes [{ header: 'Nom', key: 'nom', width: 30 }, ...]
 * @param {String} sheetName - Nom de la feuille/fichier
 */
export const exportToExcel = async (data, columns, sheetName) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);

  // 1. Définir les colonnes
  sheet.columns = columns;

  // 2. Ajouter les données
  sheet.addRows(data);

  // 3. 🔥 STYLING HAUT GAMME 🔥

  // A. Header Style (Indigo Background, White Text, Bold)
  const headerRow = sheet.getRow(1);
  headerRow.height = 30;

  headerRow.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4F46E5" }, // Indigo 600
    };
    cell.font = {
      name: "Arial",
      color: { argb: "FFFFFFFF" }, // White
      bold: true,
      size: 12,
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = {
      bottom: { style: "medium", color: { argb: "FF312E81" } },
    };
  });

  // B. Data Style (Zebra Effect + Borders)
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      // Skip Header
      row.height = 20;

      row.eachCell((cell) => {
        cell.alignment = {
          vertical: "middle",
          wrapText: true,
          horizontal: "left",
        };
        cell.border = {
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };

        // Zebra Striping (Ligne grise/blanche)
        if (rowNumber % 2 === 0) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF8FAFC" }, // Slate 50
          };
        }
      });
    }
  });

  // 4. Générer le fichier
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(
    blob,
    `TaskMe_${sheetName}_${format(new Date(), "yyyyMMdd_HHmm")}.xlsx`
  );
};
