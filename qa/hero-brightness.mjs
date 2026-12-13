import {chromium} from 'playwright-core';
import {writeFile} from 'node:fs/promises';

import {serve, pages, executablePath, decodeHero} from './server.mjs';

const {server, origin} = await serve();
const rows = [];
let browser;
try {
  browser = await chromium.launch({executablePath, args:['--no-sandbox']});
  for (const route of pages) for (const width of [360,390,430,768,1280,1440,1920]) {
    const height = ({768:1024,1280:800,1440:900,1920:1080})[width] || 844;
    const page = await browser.newPage({viewport:{width,height}, reducedMotion:'reduce'});
    await page.goto(origin+'/'+route);
    await page.evaluate(decodeHero);
    const clip = await page.evaluate(() => {
      for (const el of document.querySelectorAll('.hero,.hero picture,.hero img')) {
        const s=getComputedStyle(el);
        if (s.filter!=='none'||s.opacity!=='1'||s.mixBlendMode!=='normal') throw Error('Image compositing on '+el.tagName);
      }
      const y=Math.ceil(document.querySelector('header').getBoundingClientRect().bottom);
      return {x:0,y,width:innerWidth,height:Math.floor(document.querySelector('.hero-copy').getBoundingClientRect().top)-y};
    });
    if (clip.height < 200 || clip.y>80) throw Error('Insufficient clear area');
    // Both samples come from the compositor. Compare decoded pixels, so any
    // difference, even one that cancels in the band average, fails the check.
    const live=await page.screenshot({clip, animations:"disabled"});
    await page.addStyleTag({content:'header::before,.hero-copy::before{display:none!important}'});
    const plain=await page.screenshot({clip});
    const sample=await page.evaluate(async ([render,source])=>{
      const linear=Float64Array.from({length:256},(_,i)=>i<=10 ? i/3294.6 : ((i/255+.055)/1.055)**2.4);
      async function decode(url) {
        const image=new Image();
        image.src='data:image/png;base64,'+url;
        await image.decode();
        const canvas=document.createElement('canvas');
        canvas.width=image.naturalWidth;
        canvas.height=image.naturalHeight;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(image,0,0);
        return ctx.getImageData(0,0,canvas.width,canvas.height).data;
      }
      const a=await decode(render), b=await decode(source);
      if (!a.length || a.length!==b.length) throw Error('Band size mismatch');
      let x=0,y=0,changed=0;
      for(let i=0;i<a.length;i+=4){
        changed+=Number(a[i]!==b[i] || a[i+1]!==b[i+1] || a[i+2]!==b[i+2] || a[i+3]!==b[i+3]);
        x+=.2126*linear[a[i]]+.7152*linear[a[i+1]]+.0722*linear[a[i+2]];
        y+=.2126*linear[b[i]]+.7152*linear[b[i+1]]+.0722*linear[b[i+2]];
      }
      return [x*4/a.length,y*4/b.length,Math.abs(x-y)/y*100,changed];
    },[live.toString('base64'),plain.toString('base64')]);
    if (sample[3]) throw Error(route+' at '+width+'px changed '+sample[3]+' pixels');
    rows.push([route,width,clip.y,clip.y+clip.height,...sample.slice(0,3)]);
    await page.close();
  }
} finally {await browser?.close();server.close();}
const worst=rows.reduce((a,b)=>a[6]>b[6]?a:b);
const summary='Maximum mean luminance difference '+worst[6].toFixed(3)+'% ('+worst[0]+', '+worst[1]+'px).';
await writeFile('hero-brightness.md',['# Hero brightness','',summary,'','Each decoded cover matches its active WebP preload at the tested viewport. Full-width band from header bottom to copy top, excluding the navbar and lower copy gradient. Linear sRGB relative luminance. Reference uses the same decoded source and crop with the two scrims disabled. Hero, picture and image computed styles verified at opacity 1, filter none and normal blending.','','| Page | Width | Start y | End y (exclusive) | Render | Reference | Difference % |','|---|---:|---:|---:|---:|---:|---:|',...rows.map(r=>'| '+r.map((v,i)=>i>=4?v.toFixed(5):v).join(' | ')+' |'),''].join('\n'));
console.log(summary);
if(worst[6]!==0) process.exitCode=1;
