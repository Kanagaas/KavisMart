// KavisMart Studio cloud-save helper (ES module).
// Pass an initialized Supabase client and the current authenticated user.
// projects table expected: id UUID, user_id UUID, title, app_key, content JSON/JSONB, updated_at.
export async function saveProject({ supabase, user, project }) {
  if (!supabase || !user?.id) throw new Error("Sign in to save projects to the cloud.");
  if (!project || typeof project !== "object") throw new Error("Project data is missing.");
  const payload = {
    user_id: user.id,
    title: String(project.title ?? "Untitled project").slice(0, 200),
    app_key: String(project.app_key ?? project.appKey ?? "studio").slice(0, 100),
    content: project.content ?? project,
    updated_at: new Date().toISOString()
  };
  if (project.id) payload.id = project.id;
  const { data, error } = await supabase.from("projects").upsert(payload, { onConflict: "id" }).select("id,user_id,title,app_key,updated_at").single();
  if (error) throw error;
  if (data.user_id !== user.id) throw new Error("Ownership verification failed.");
  return data;
}

export async function loadProjects({ supabase, user }) {
  if (!supabase || !user?.id) throw new Error("Sign in to load cloud projects.");
  const { data, error } = await supabase.from("projects").select("id,user_id,title,app_key,content,updated_at").eq("user_id", user.id).order("updated_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// Use a UI-level debounce (e.g. 800–1500 ms) and show explicit Saved / Saving / Failed state.
// Avoid silently overwriting newer edits: track a local revision and discard stale save results.
