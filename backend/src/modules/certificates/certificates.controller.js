import * as certService from './certificates.service.js';

export const getDashboard = async (req, res) => {
  const data = await certService.getStudentDashboard(req.user.id);
  res.json({ data });
};

export const listMyCertificates = async (req, res) => {
  const data = await certService.listMyCertificates(req.user.id);
  res.json({ data });
};

export const downloadCertificatePdf = async (req, res) => {
  const { buffer, filename } = await certService.generateCertificatePdf(
    req.user.id,
    req.params.certificateCode
  );
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  res.send(buffer);
};

export const verifyPublicCertificate = async (req, res) => {
  const data = await certService.verifyCertificate(req.params.certificateCode);
  res.json({ data });
};
