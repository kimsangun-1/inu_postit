import { createClient } from "@/lib/supabase/server";

export interface Campus {
  id: string;
  slug: string;
  name: string;
  short_name?: string | null;
  primary_color?: string | null;
  accent_color?: string | null;
  is_active: boolean;
}

export const INU_THEME = {
  primary: "#003876",
  accent: "#C9A227",
  title: "INU 포스트잇 소개팅",
} as const;

export async function getCampusBySlug(slug: string): Promise<Campus | null> {
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) return null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("campuses")
      .select("*")
      .eq("slug", normalizedSlug)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data as Campus;
  } catch {
    return null;
  }
}
