import { Settings2 } from "lucide-react";

export function SetupNotice() {
  return <div className="auth-card"><span className="auth-setup-icon"><Settings2 size={22} /></span><p className="eyebrow">Accounts</p><h1>Accounts are almost ready.</h1><p className="auth-lead">Firebase isn’t connected yet. Add the <code>NEXT_PUBLIC_FIREBASE_*</code> values to <code>.env.local</code> (and to your Vercel project), then restart the dev server.</p></div>;
}
