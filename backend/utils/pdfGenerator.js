const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const generateInvoicePDF = (invoiceData, filePath) => {
  return new Promise((resolve, reject) => {
    try {
      // Create folder if not exists
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const doc = new PDFDocument({ margin: 50 });
      const writeStream = fs.createWriteStream(filePath);

      doc.pipe(writeStream);

      // Header
      doc.fillColor('#4B5563').fontSize(20).text('MemoEvents Platform', { align: 'right' });
      doc.fontSize(10).text('Your Ultimate Event Partner', { align: 'right' });
      doc.moveDown();

      // Invoice Title
      doc.fillColor('#1F2937').fontSize(26).text('INVOICE', { bold: true });
      doc.fontSize(10).text(`Invoice Date: ${new Date().toLocaleDateString()}`);
      doc.text(`Event Name: ${invoiceData.eventName}`);
      doc.moveDown();

      // Divider
      doc.moveTo(50, doc.y).lineTo(550, doc.y).strokeColor('#E5E7EB').stroke();
      doc.moveDown();

      // Client details
      doc.fontSize(12).text('Billed To:', { bold: true });
      doc.fontSize(10).text(`Name: ${invoiceData.clientName}`);
      doc.text(`Email: ${invoiceData.clientEmail}`);
      doc.text(`Phone: ${invoiceData.clientPhone}`);
      doc.moveDown();

      // Service Details
      doc.fontSize(12).text('Service & Charges Details:', { bold: true });
      doc.moveDown(0.5);
      doc.fontSize(10).text(invoiceData.serviceDetails);
      doc.moveDown(2);

      // Financial breakdown
      const startX = 350;
      doc.fontSize(10).text('Subtotal:', startX, doc.y);
      doc.text(`$${invoiceData.amount.toFixed(2)}`, startX + 100, doc.y, { align: 'right' });
      doc.moveDown(0.5);

      doc.text('Tax (GST):', startX, doc.y);
      doc.text(`$${invoiceData.tax.toFixed(2)}`, startX + 100, doc.y, { align: 'right' });
      doc.moveDown(0.5);

      doc.fontSize(12).fillColor('#111827').text('Total Due:', startX, doc.y, { bold: true });
      doc.text(`$${invoiceData.total.toFixed(2)}`, startX + 100, doc.y, { align: 'right', bold: true });
      doc.moveDown();

      // Footer
      doc.moveDown(4);
      doc.fontSize(10).fillColor('#9CA3AF').text('Thank you for choosing MemoEvents!', { align: 'center' });
      
      doc.end();

      writeStream.on('finish', () => {
        resolve(filePath);
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};

const generateReportPDF = (reportData, filePath) => {
  return new Promise((resolve, reject) => {
    try {
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const doc = new PDFDocument({ margin: 50 });
      const writeStream = fs.createWriteStream(filePath);

      doc.pipe(writeStream);

      // Header
      doc.fillColor('#4B5563').fontSize(18).text('MemoEvents - Analytics & Reporting', { align: 'right' });
      doc.moveDown();

      // Report Title
      doc.fillColor('#1F2937').fontSize(24).text(reportData.reportType, { bold: true });
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleDateString()}`);
      doc.text(`Author: ${reportData.authorName}`);
      doc.moveDown();

      // Divider
      doc.moveTo(50, doc.y).lineTo(550, doc.y).strokeColor('#E5E7EB').stroke();
      doc.moveDown();

      // Content
      doc.fontSize(12).text('Report Summary:', { bold: true });
      doc.moveDown(0.5);

      reportData.summaryLines.forEach(line => {
        doc.fontSize(10).fillColor('#374151').text(line);
        doc.moveDown(0.2);
      });
      doc.moveDown();

      if (reportData.tableData && reportData.tableData.length > 0) {
        doc.moveDown();
        doc.fontSize(12).fillColor('#1F2937').text('Detailed Metrics:', { bold: true });
        doc.moveDown(0.5);

        // Header Row
        let y = doc.y;
        doc.fontSize(10).fillColor('#111827');
        reportData.headers.forEach((h, i) => {
          doc.text(h, 50 + (i * 120), y, { bold: true });
        });
        doc.moveDown(0.5);

        // Data Rows
        reportData.tableData.forEach(row => {
          y = doc.y;
          doc.fontSize(9).fillColor('#4B5563');
          row.forEach((cell, i) => {
            doc.text(String(cell), 50 + (i * 120), y);
          });
          doc.moveDown(0.5);
        });
      }

      doc.moveDown(4);
      doc.fontSize(9).fillColor('#9CA3AF').text('Confidential - Internal Use Only', { align: 'center' });
      
      doc.end();

      writeStream.on('finish', () => {
        resolve(filePath);
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  generateInvoicePDF,
  generateReportPDF
};
