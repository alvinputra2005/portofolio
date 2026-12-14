import {spawn} from 'node:child_process';
import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd());
if(!process.env.DATABASE_URL)throw Error('DATABASE_URL is missing locally');
const settings={DATABASE_URL:process.env.DATABASE_URL,LOCAL_ADMIN_NO_AUTH:'false',...(process.env.GEMINI_API_KEY?{GEMINI_API_KEY:process.env.GEMINI_API_KEY}:{}),...(process.env.GEMINI_MODEL?{GEMINI_MODEL:process.env.GEMINI_MODEL}:{})};
for(const environment of ['production','preview'])for(const [name,value]of Object.entries(settings)){
 await new Promise((resolve,reject)=>{
  const child=spawn('cmd.exe',['/d','/c','npx.cmd','--yes','vercel','env','add',name,environment,'--force',...(/DATABASE_URL|API_KEY/.test(name)?['--sensitive']:[])],{windowsHide:true,stdio:['pipe','pipe','pipe']});
  let output='';child.stdout.on('data',data=>output+=data);child.stderr.on('data',data=>output+=data);
  child.on('error',reject);child.on('exit',code=>{
   if(code===0){console.log(`Configured ${name} (${environment})`);resolve();}
   else {for(const secret of Object.values(settings))if(secret.length>5)output=output.split(secret).join('[redacted]');reject(Error(output.slice(-1500)));}
  });child.stdin.end(value);
 });
}
