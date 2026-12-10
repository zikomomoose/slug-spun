import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "./auth-middleware";

export const requireAdmin = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ context, next }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });

    if (error) {
      console.error("[Admin] Role check failed", error.code);
      throw new Response("Unable to verify admin access", { status: 500 });
    }
    if (!isAdmin) throw new Response("Forbidden", { status: 403 });

    return next();
  });
