import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendDistributionApplicationAlert } from '@/lib/email';
import { createAdminSupabase, isServerSupabaseConfigured } from '@/lib/supabase/server';

const ALLOWED_TRACK_HOSTS = [
  'untitled.stream',
  'soundcloud.com',
  'on.soundcloud.com',
  'dropbox.com',
  'drive.google.com',
];

function isValidTrackHost(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    return ALLOWED_TRACK_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`)
    );
  } catch {
    return false;
  }
}

const distributionSchema = z.object({
  artistName: z.string().trim().min(2, 'Enter your artist or project name.').max(120),
  email: z.string().trim().email('Enter a valid contact email.').max(180),
  trackUrl: z
    .string()
    .trim()
    .url('Enter a valid private track link.')
    .max(500)
    .refine(
      isValidTrackHost,
      'Track link must be from Untitled.stream, SoundCloud, Dropbox, or Google Drive.'
    ),
  profileUrl: z
    .string()
    .trim()
    .url('Enter a valid Spotify, Apple Music, or Instagram URL.')
    .max(500),
  dealType: z.enum([
    'Distribution Deal (Royalty Split)',
    'Distribution + Creative Direction',
    'Paid Brand / Creative Direction',
  ]),
  pitch: z
    .string()
    .trim()
    .min(5, 'Add a short pitch or release goal.')
    .max(280, 'Keep your pitch under 280 characters.'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = distributionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please check your application fields.' },
        { status: 400 }
      );
    }

    const admin = createAdminSupabase();
    if (!admin || !isServerSupabaseConfigured()) {
      return NextResponse.json(
        {
          ok: true,
          demo: true,
          id: `demo-dist-${Date.now()}`,
        },
        { status: 201 }
      );
    }

    const { data, error } = await admin
      .from('distribution_applications')
      .insert({
        artist_name: parsed.data.artistName,
        email: parsed.data.email.toLowerCase(),
        track_url: parsed.data.trackUrl,
        profile_url: parsed.data.profileUrl,
        deal_type: parsed.data.dealType,
        pitch: parsed.data.pitch,
        status: 'new',
      })
      .select('id')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await sendDistributionApplicationAlert({
      artistName: parsed.data.artistName,
      email: parsed.data.email,
      trackUrl: parsed.data.trackUrl,
      profileUrl: parsed.data.profileUrl,
      dealType: parsed.data.dealType,
      pitch: parsed.data.pitch,
    });

    return NextResponse.json({ ok: true, id: data?.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid application payload.' }, { status: 400 });
  }
}
