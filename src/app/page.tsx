import { cookies } from "next/headers";
import { Landing } from "@/components/home/Landing";
import { Dashboard } from "@/components/dashboard/Dashboard";

/**
 * La raíz es el dashboard para quien tiene sesión y la portada para el resto. Se decide en el
 * servidor por la cookie de sesión (sin parpadeo); si la sesión resultó vencida, el dashboard
 * cae en la portada cuando el store confirma que no hay usuario.
 */
export default async function HomePage() {
  const hasSession = (await cookies()).has("gm_session");
  return hasSession ? <Dashboard fallback={<Landing />} /> : <Landing />;
}
