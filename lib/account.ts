import { createAdminClient } from "@/lib/supabase-admin";

// SERVER ONLY. Closes and anonymises an account. Callers must already have checked who is asking.

const BUCKET = "listing-photos";

// Listing photos are stored as <user id>/<listing id>/<file>
async function removePhotos(admin: ReturnType<typeof createAdminClient>, userId: string) {
  const { data: folders } = await admin.storage.from(BUCKET).list(userId, { limit: 1000 });
  for (const folder of folders ?? []) {
    const { data: files } = await admin.storage.from(BUCKET).list(`${userId}/${folder.name}`, { limit: 100 });
    const paths = (files ?? []).map((f) => `${userId}/${folder.name}/${f.name}`);
    if (paths.length > 0) await admin.storage.from(BUCKET).remove(paths);
  }
}

export async function closeAccount(userId: string): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { data } = await admin.auth.admin.getUserById(userId);
  const user = data.user;
  if (!user) return { error: "That account couldn’t be found." };

  const name = (user.user_metadata as { full_name?: string } | undefined)?.full_name ?? "";
  const { error } = await admin.rpc("close_account", { p_user: userId, p_name: name });
  if (error) return { error: error.code === "P0001" ? error.message : "We couldn’t delete the account." };

  try {
    await removePhotos(admin, userId);
  } catch {
    // Photos left behind are no longer shown anywhere; they can be removed by hand
  }

  // Clear personal details, then soft delete: the email is scrambled and nobody can sign in again,
  // but past orders still have an account to belong to
  const blank = Object.fromEntries(Object.keys(user.user_metadata ?? {}).map((k) => [k, null]));
  await admin.auth.admin.updateUserById(userId, { user_metadata: blank });
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId, true);
  if (deleteError) return { error: "The details were removed, but the sign-in couldn’t be closed. Please try again." };
  return {};
}
