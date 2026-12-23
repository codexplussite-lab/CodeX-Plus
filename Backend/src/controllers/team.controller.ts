import { Request, Response } from 'express';
import { storage } from '../db/storage';

const slugify = (val: string, idx: number): string =>
  val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || `member-${idx + 1}`;

const extractCmsTeam = async (): Promise<Array<Record<string, unknown>>> => {
  const cms = await storage.getCmsContent();
  const rawTeam = cms && typeof cms === 'object' ? (cms as Record<string, unknown>).team : null;
  const list = Array.isArray(rawTeam)
    ? rawTeam
    : rawTeam && typeof rawTeam === 'object' && Array.isArray((rawTeam as Record<string, unknown>).members)
      ? ((rawTeam as Record<string, unknown>).members as unknown[])
      : [];

  return list
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((m, idx) => ({
      id: typeof m.id === 'string' && m.id.trim() ? m.id.trim() : slugify(String(m.name || ''), idx),
      name: String(m.name || ''),
      role: String(m.role || ''),
      specialty: String(m.specialty || m.bio || ''),
      location: String(m.location || 'Karachi, Pakistan'),
      image: typeof m.image === 'string' ? m.image : '',
    }))
    .filter((m) => m.name.length > 0);
};

export const getTeamMembers = async (_req: Request, res: Response): Promise<void> => {
  const team = await extractCmsTeam();
  res.status(200).json({
    success: true,
    count: team.length,
    data: team,
  });
};

export const getTeam = getTeamMembers;

export const getTeamMemberById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const team = await extractCmsTeam();
  const member = team.find((m) => String(m.id).toLowerCase() === id.toLowerCase());

  if (!member) {
    res.status(404).json({
      success: false,
      message: `Team member '${id}' not found`,
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: member,
  });
};
