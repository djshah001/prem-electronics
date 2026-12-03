import { timingSafeEqual } from "node:crypto";
import { Router, type Response } from "express";
import { adminOnly, authenticate } from "../../core/middlewares/authGuard.js";
import { asyncHandler } from "../../core/middlewares/asyncHandler.js";
import { AppError } from "../../core/errors/appError.js";
import { invoiceService, getInvoicePublicToken } from "./invoice.service.js";

const router = Router();

const servePublicInvoicePdf = async (
  orderId: string,
  token: string,
  res: Response,
) => {
  const expectedToken = getInvoicePublicToken(orderId);
  const tokenBuf = Buffer.from(token);
  const expectedBuf = Buffer.from(expectedToken);
  if (
    !token ||
    tokenBuf.length !== expectedBuf.length ||
    !timingSafeEqual(tokenBuf, expectedBuf)
  ) {
    throw new AppError("Invalid or expired invoice link.", 403);
  }
  const invoice = await invoiceService.issueForOrder(orderId);
  res
    .type("application/pdf")
    .setHeader(
      "Content-Disposition",
      `attachment; filename="${invoice.invoiceNumber}.pdf"`,
    );
  res.send(invoice.pdfBytes);
};

router.get(
  "/public/:orderId/pdf",
  asyncHandler(async (req, res) => {
    await servePublicInvoicePdf(
      String(req.params.orderId),
      String(req.query.token || ""),
      res,
    );
  }),
);

router.get(
  "/public/:orderId/:token/:filename",
  asyncHandler(async (req, res) => {
    if (!String(req.params.filename || "").toLowerCase().endsWith(".pdf")) {
      throw new AppError("Invalid invoice filename.", 400);
    }
    await servePublicInvoicePdf(
      String(req.params.orderId),
      String(req.params.token || ""),
      res,
    );
  }),
);

router.get(
  "/preview",
  ...adminOnly,
  asyncHandler(async (_req, res) => {
    const rendered = await invoiceService.preview();
    res
      .type("application/pdf")
      .setHeader(
        "Content-Disposition",
        'inline; filename="invoice-preview.pdf"',
      );
    res.setHeader("X-Invoice-Pages", String(rendered.pageCount));
    res.send(rendered.buffer);
  }),
);

router.get(
  "/orders/:orderId/pdf",
  authenticate,
  asyncHandler(async (req, res) => {
    const isAdmin =
      req.user!.role === "admin" || req.user!.role === "superadmin";
    const invoice = await invoiceService.issueForOrder(
      String(req.params.orderId),
      isAdmin ? undefined : req.user!.id,
    );
    res
      .type("application/pdf")
      .setHeader(
        "Content-Disposition",
        `attachment; filename="${invoice.invoiceNumber}.pdf"`,
      );
    res.send(invoice.pdfBytes);
  }),
);

export default router;
