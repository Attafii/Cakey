import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Cakey — Make a wish, send a little magic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <div style={{display:'flex',width:'100%',height:'100%',background:'#153c35',color:'#fff7e8',padding:52,fontFamily:'Arial',gap:30}}>
      <div style={{display:'flex',flexDirection:'column',justifyContent:'center',width:528,borderRadius:28,padding:38,background:'linear-gradient(145deg,#fff7e8,#f5e4cf)',color:'#153c35'}}>
        <div style={{display:'flex',fontSize:24,letterSpacing:2,fontWeight:700,color:'#963e49'}}>CAKEY · MADE BY YOU</div>
        <div style={{display:'flex',flexDirection:'column',fontSize:67,lineHeight:1.01,fontWeight:700,marginTop:30}}>
          <span>Make a wish.</span>
          <span style={{color:'#963e49'}}>Send a little</span>
          <span style={{color:'#963e49'}}>magic.</span>
        </div>
        <div style={{display:'flex',fontSize:24,lineHeight:1.4,marginTop:28}}>Create a personalized 3D cake and share a private, timed surprise.</div>
      </div>
      <div style={{display:'flex',position:'relative',width:535,borderRadius:28,overflow:'hidden',background:'radial-gradient(ellipse at 50% 35%,#6c8061,#17382d 63%,#102a24)'}}>
        <div style={{position:'absolute',left:140,top:65,display:'flex',alignItems:'center',justifyContent:'center',borderRadius:18,width:254,height:68,background:'#fff0d8',border:'3px solid #d4b17c',color:'#713748',fontSize:25,fontStyle:'italic',fontWeight:700}}>Made for you</div>
        <div style={{position:'absolute',left:190,top:129,width:7,height:70,background:'#eac687'}}/>
        <div style={{position:'absolute',right:190,top:129,width:7,height:70,background:'#eac687'}}/>
        {[{w:222,h:62,top:184},{w:280,h:70,top:243},{w:344,h:82,top:310}].map(({w,h,top},i)=><div key={i} style={{display:'flex',position:'absolute',width:w,height:h,left:(535-w)/2,top,borderRadius:18,background:'linear-gradient(180deg,#d58382,#af5b65)',borderBottom:'6px solid #f7ead1'}}>
          <div style={{position:'absolute',left:0,right:0,top:0,height:20,borderRadius:20,background:'#fff2da'}}/>
          {[0,1,2,3,4,5].map(j=><div key={j} style={{position:'absolute',width:13,height:21+j%3*5,left:13+j*(w-40)/5,top:9,borderRadius:10,background:'#fff2da'}} />)}
        </div>)}
        <div style={{position:'absolute',left:72,right:72,top:388,height:18,borderRadius:28,background:'#d7b780'}}/>
        <div style={{position:'absolute',top:137,left:262,width:10,height:48,borderRadius:5,background:'#fff2da'}}/>
        <div style={{position:'absolute',top:114,left:258,width:16,height:23,borderRadius:20,background:'#ffd191'}}/>
        <div style={{position:'absolute',left:40,right:40,bottom:45,display:'flex',justifyContent:'center',fontSize:20,letterSpacing:1.5,color:'#f2d8ad'}}>DESIGN · WRITE · SEND</div>
      </div>
    </div>,
    size
  );
}
