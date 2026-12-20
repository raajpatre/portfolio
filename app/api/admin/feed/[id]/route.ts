import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { feedUpdateSchema } from "@/lib/validation/feed";
import { getFeedSchemaError } from "@/lib/feed";
import { verifyAdminAuth } from "@/lib/auth-check";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const auth = await verifyAdminAuth();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = await request.json();
    const parsedData = feedUpdateSchema.parse(body);
    if (parsedData.photos && !parsedData.photo_crops) parsedData.photo_crops = [];

    const { data, error } = await adminClient
      .from('feed_entries')
      .update(parsedData)
      .eq('id', params.id)
      .select()
      .single();

    const schemaError = getFeedSchemaError(error);
    if (schemaError) {
      return NextResponse.json({ error: schemaError }, { status: 503 });
    }
    if (error?.code === "23514" && error.message.includes("feed_entries_photo_title")) {
      return NextResponse.json({ error: "Add a title for an entry with photos." }, { status: 400 });
    }
    if (error) throw error;

    revalidatePath("/feed");
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    console.error("Feed Update Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const auth = await verifyAdminAuth();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const { error } = await adminClient
      .from('feed_entries')
      .delete()
      .eq('id', params.id);

    if (error) throw error;

    revalidatePath("/feed");
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Feed Delete Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
