// KavisMart Studio cloud-save helper (ES module).
// All mutations require an authenticated user and must be backed by owner-scoped RLS.
function requireUser(supabase, user) {
  if (!supabase || !user?.id) throw new Error("Sign in to use cloud projects.");
}
export async function saveProject({ supabase, user, project }) {
  requireUser(supabase, user);
  if (!project || typeof project !== "object") throw new Error("Project data is missing.");
  const payload = {
    user_id: user.id,
    title: String(project.title ?? "Untitled project").slice(0, 200),
    app_key: String(project.app_key ?? project.appKey ?? "studio").slice(0, 100),
    content: project.content ?? project,
    updated_at: new Date().toISOString()
  };
  // Avoid a blind upsert: an existing ID must belong to this user.
  const query = project.id
    ? supabase.from("projects").update(payload).eq("id", project.id).eq("user_id", user.id)
    : supabase.from("projects").insert(payload);
  const { data, error } = await query.select("id,user_id,title,app_key,updated_at").single();
  if (error) throw error;
  if (!data || data.user_id !== user.id) throw new Error("Ownership verification failed.");
  return data;
}
export async function loadProjects({ supabase, user }) {
  requireUser(supabase, user);
  const { data, error } = await supabase.from("projects")
    .select("id,user_id,title,app_key,content,updated_at")
    .eq("user_id", user.id).order("updated_at", { ascending: false });
  if (error) throw error;
  if ((data ?? []).some(row => row.user_id !== user.id))
    throw new Error("Cloud project ownership mismatch.");
  return data ?? [];
}
// Keep a local backup until the server confirms a save.
// UI must debounce writes and distinguish Saving, Saved, and Failed.
