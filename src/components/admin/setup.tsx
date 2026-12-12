import Link from "next/link";
export function Setup({message="Neon database is disconnected."}:{message?:string}) {
 return <div className="admin-setup"><h1>Connect your workspace</h1><p>{message}</p><ol><li>Set the Neon connection in <code>.env.local</code>, then restart the server.</li><li>Set up the schema and data using <code>docs/admin-setup.md</code>.</li><li>Create an administrator account to enable sign-in.</li></ol><Link className="admin-button" href="/alvin-ganteng/login">Go to sign-in</Link><Link className="admin-button secondary" href="/">View portfolio</Link></div>;
}
