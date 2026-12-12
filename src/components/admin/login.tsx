"use client";
import {useState,type FormEvent} from "react";
import Link from "next/link";
import {api} from "./api";
export function LoginForm(){const[error,setError]=useState("");const[busy,setBusy]=useState(false);async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setError("");const values=new FormData(event.currentTarget);try{await api("/auth",{method:"POST",body:JSON.stringify({email:values.get("email"),password:values.get("password")})});window.location.assign("/alvin-ganteng/konten/profile");}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
return <div className="admin-login-card"><Link href="/" className="admin-brand">alvin<span>.</span></Link><h1>Welcome back</h1><p>Sign in to manage your portfolio.</p><form onSubmit={submit}><label>Email<input autoComplete="username" name="email" type="email" required/></label><label>Password<input autoComplete="current-password" name="password" type="password" required/></label>{error&&<p className="admin-error" role="alert">{error}</p>}<button className="admin-button" disabled={busy}>{busy?"Signing in…":"Sign in"}</button></form><small>Administrator access only.</small></div>;
}
