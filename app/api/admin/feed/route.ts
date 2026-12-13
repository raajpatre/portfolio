import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { feedSchema } from "@/lib/validation/feed";
import { getFeedSchemaError } from "@/lib/feed";
import { verifyAdminAuth } from "@/lib/auth-check";

export async function POST(request: Request) {
  const auth = await verifyAdminAuth();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = await request.json();
    const parsedData = feedSchema.parse(body);

    const { data, error } = await adminClient
      .from('feed_entries')
      .insert([parsedData])
      .select()
      .single();

    const schemaError = getFeedSchemaError(error);
    if (schemaError) {
      return NextResponse.json({ error: schemaError }, { status: 503 });
    }
    if (error) throw error;

    revalidatePath("/feed");
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    console.error("Feed Create Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
