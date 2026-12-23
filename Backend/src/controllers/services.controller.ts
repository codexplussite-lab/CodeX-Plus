import { Request, Response } from 'express';
import { storage } from '../db/storage';

const slugify = (val: string, idx: number): string =>
  val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || `service-${idx + 1}`;

const extractCmsServices = async (): Promise<Array<Record<string, unknown>>> => {
  const cms = await storage.getCmsContent();
  const rawServices = cms && typeof cms === 'object' ? (cms as Record<string, unknown>).services : null;
  const list = Array.isArray(rawServices)
    ? rawServices
    : rawServices && typeof rawServices === 'object' && Array.isArray((rawServices as Record<string, unknown>).items)
      ? ((rawServices as Record<string, unknown>).items as unknown[])
      : [];

  return list
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((s, idx) => {
      const tags = Array.isArray(s.tags) ? s.tags.map(String) : [];
      const title = String(s.title || '');
      return {
        id: typeof s.id === 'string' && s.id.trim() ? s.id.trim() : slugify(title, idx),
        num: String(s.num || String(idx + 1).padStart(2, '0')),
        title,
        tag: String(s.tag || tags[0] || 'Engineering'),
        description: String(s.description || s.body || s.desc || ''),
        tags,
        image: typeof s.image === 'string' ? s.image : '',
      };
    })
    .filter((s) => s.title.length > 0);
};

export const getServices = async (_req: Request, res: Response): Promise<void> => {
  const services = await extractCmsServices();
  res.status(200).json({
    success: true,
    count: services.length,
    data: services,
  });
};

export const getServiceById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const services = await extractCmsServices();
  const service = services.find((s) => String(s.id).toLowerCase() === id.toLowerCase());

  if (!service) {
    res.status(404).json({
      success: false,
      message: `Discipline '${id}' not found`,
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: service,
  });
};
