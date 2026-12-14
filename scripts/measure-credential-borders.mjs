import fs from 'node:fs/promises';import sharp from 'sharp';
const manifest=JSON.parse(await fs.readFile('src/data/local-credentials.json','utf8'));const bounds={};
for(const photo of Object.keys(manifest.images)){
 const {data,info}=await sharp('public'+photo).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});const {width:w,height:h,channels:c}=info;
 const white=(x,y)=>{let i=(y*w+x)*c;return data[i]>=245&&data[i+1]>=245&&data[i+2]>=245};
 const row=y=>{for(let x=0;x<w;x++)if(!white(x,y))return false;return true};const col=x=>{for(let y=0;y<h;y++)if(!white(x,y))return false;return true};
 let l=0,r=0,t=0,b=0;while(t<h*.2&&row(t))t++;while(b<h*.2&&row(h-1-b))b++;while(l<w*.2&&col(l))l++;while(r<w*.2&&col(w-1-r))r++;
 if(l||r||t||b)bounds[photo]={left:l,top:t,width:w-l-r,height:h-t-b};
}
await fs.writeFile('src/data/credential-preview-bounds.json',JSON.stringify(bounds,null,2)+'\n');console.log('Preview bounds',bounds['/images/credentials/garuda-hacks-7-1.webp']);
