import type { CakeConfig } from './types';

const WIDTH = 1080;
const HEIGHT = 1350;
const scenes = {
  studio: ['#466451','#102a24'],
  horizon: ['#b98561','#37293b'],
  starlight: ['#526d8b','#172039'],
  confetti: ['#926478','#30283e'],
  fireworks: ['#77594f','#211b35']
} as const;

function rounded(ctx: CanvasRenderingContext2D, x:number,y:number,w:number,h:number,r:number, color:string) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x,y,w,h,r);
  else {const k=Math.min(r,w/2,h/2);ctx.moveTo(x+k,y);ctx.arcTo(x+w,y,x+w,y+h,k);ctx.arcTo(x+w,y+h,x,y+h,k);ctx.arcTo(x,y+h,x,y,k);ctx.arcTo(x,y,x+w,y,k);ctx.closePath();}
  ctx.fillStyle=color;
  ctx.fill();
}

function wrapped(ctx: CanvasRenderingContext2D, text:string, width:number): string[] {
  const lines:string[]=[];
  for (const paragraph of text.split(/\r?\n/)) {
    let line='';
    for (const word of paragraph.split(/\s+/)) {
      const next=line?line+' '+word:word;
      if(ctx.measureText(next).width <= width){line=next;continue}
      if(line){lines.push(line);line=''}
      for(const part of Array.from(word)){
        if(ctx.measureText(line+part).width>width && line){lines.push(line);line=''}
        line+=part;
      }
    }
    lines.push(line);
  }
  return lines;
}

function drawText(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,maxLines:number,startSize:number,lineHeight:number,color:string) {
  let size=startSize, lines:string[];
  do {
    ctx.font=`500 ${size}px system-ui, sans-serif`;
    lines=wrapped(ctx,text,width);
    if(lines.length<=maxLines||size<=18)break;
    size-=2;
  } while(true);
  if(lines.length>maxLines) lines=wrapped(ctx,text.replace(/\s+/g,' ').trim(),width);
  ctx.fillStyle=color;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  lines.slice(0,maxLines).forEach((line,i)=>ctx.fillText(i===maxLines-1&&lines.length>maxLines?line+'…':line,x,y+i*lineHeight,width));
}

/** Renders an original keepsake illustration from authorized config. No media requests. */
export function createKeepsake(config: CakeConfig): Promise<Blob> {
  return new Promise((resolve,reject)=>{
    try{
      const canvas=document.createElement('canvas');
      canvas.width=WIDTH;canvas.height=HEIGHT;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw new Error('Image generation is unavailable.');
      const [glow,shadow]=scenes[config.sceneStyle??'studio'];
      const gradient=ctx.createRadialGradient(540,350,60,540,350,740);
      gradient.addColorStop(0,glow);gradient.addColorStop(1,shadow);
      ctx.fillStyle=gradient;ctx.fillRect(0,0,WIDTH,HEIGHT);
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#efcc90';ctx.font='600 24px system-ui,sans-serif';ctx.fillText('CAKEY · A LITTLE MAGIC',540,78,950);
      ctx.fillStyle='#fff5e4';ctx.font='600 67px Georgia,serif';ctx.fillText(config.cakeName.trim()||'Made for you',540,156,920);
      ctx.fillStyle='#f3d8b2';ctx.font='500 29px system-ui,sans-serif';ctx.fillText([config.occasion,config.age].filter(Boolean).join(' · ')||'A little celebration',540,218,900);

      const layers=Math.max(1,Math.min(8,Math.round(config.layers)||1));
      const candles=Math.max(1,Math.min(12,Math.round(config.candles)||1));
      const base=720, tierHeight=Math.min(85,350/layers);
      const widthAt=(layer:number)=>690-layer*Math.min(50,320/Math.max(1,layers-1));
      ctx.fillStyle='#d7b780';ctx.beginPath();ctx.ellipse(540,base+10,365,22,0,0,Math.PI*2);ctx.fill();
      for(let i=0;i<layers;i++){
        const w=widthAt(i),y=base-(i+1)*tierHeight,x=(WIDTH-w)/2;
        rounded(ctx,x,y,w,tierHeight+2,Math.min(19,tierHeight/3),config.cakeColor);
        ctx.fillStyle=config.frostingColor;ctx.fillRect(x+3,y+tierHeight*.72,w-6,5);
        rounded(ctx,x-2,y-1,w+4,Math.min(20,tierHeight*.34),12,config.frostingColor);
        for(let j=0;j<Math.max(5,Math.round(w/83));j++){
          const count=Math.max(5,Math.round(w/83));
          const px=x+15+(w-30)*(j+.5)/count;
          rounded(ctx,px,y+3,12,Math.min(tierHeight*.58,12+(j%3)*7),7,config.frostingColor);
        }
      }
      const topY=base-layers*tierHeight,topW=widthAt(layers-1);
      const berryPreset = ['anniversary','spring-bloom','summer-spark','autumn-toast'].some((id)=>id===config.themeId);
      const berries = config.garnish==='berries'||((!config.garnish||config.garnish==='auto')&&berryPreset);
      if(config.garnish!=='minimal') for(let i=0;i<7;i++){const x=540-topW*.4+i*topW*.8/6;ctx.beginPath();ctx.ellipse(x,topY+2,berries?8:4,berries?10:5,0,0,Math.PI*2);ctx.fillStyle=berries?(i%2?'#43486f':'#ad4055'):(i%2?'#edc890':'#be829c');ctx.fill();}
      const bannerW=Math.min(topW*1.12,320*(config.bannerScale??1));
      const bannerH=55*(config.bannerScale??1);
      for(const x of [540-bannerW*.3,540+bannerW*.3]) rounded(ctx,x-3,topY-64,6,62,2,'#cfa66e');
      rounded(ctx,540-bannerW/2,topY-64-bannerH,bannerW,bannerH,15,'#fff2da');
      ctx.font='italic 600 28px Georgia,serif';ctx.fillStyle='#713c49';ctx.fillText(config.cakeName.trim()||'Made for you',540,topY-64-bannerH/2,bannerW-25);
      for(let i=0;i<candles;i++){
        const x=540-topW*.36+(i+.5)*(topW*.72/candles);
        rounded(ctx,x-5,topY-43,10,43,4,'#fff2d9');rounded(ctx,x-1.5,topY-50,3,9,2,'#3b3032');
      }
      drawText(ctx,config.cakeText,540,768,875,2,27,31,'#fff5e4');
      rounded(ctx,65,845,950,420,26,'#fff6e5');
      ctx.fillStyle='#963e49';ctx.font='600 25px system-ui,sans-serif';ctx.fillText('A WISH FOR YOU',540,894,850);
      drawText(ctx,config.message,540,940,838,8,36,37,'#173a32');
      ctx.fillStyle='#edc98f';ctx.font='500 20px system-ui,sans-serif';ctx.fillText('A little keepsake · Made with Cakey',540,1306,900);
      canvas.toBlob(blob=>{
        canvas.width=0;canvas.height=0;
        if(blob)resolve(blob);else reject(new Error('Could not create the image.'));
      },'image/png');
    }catch(error){reject(error)}
  });
}
