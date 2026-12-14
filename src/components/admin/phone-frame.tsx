"use client";
import {Circle,Group,Path,Rect,Text,Image as CanvasImage} from "react-konva";
import type {Context} from "konva/lib/Context";
import type {MockupNode} from "@/lib/mockup/model";

// Replace the system chrome in bundled screenshots so it aligns with the frame.
const statusBars: Record<string, {sourceTop: number; sourceBottom?: number; background: string; time?: string}> = {
 "/images/projects/sarastra/home.png": {sourceTop: 91, background: "#FFFFFF"},
 "/images/projects/sarastra/planner.png": {sourceTop: 92, background: "#FFFFFF"},
 "/images/projects/sobatnira/home.png": {sourceTop: 0, background: "#FEFDF9"},
 "/images/projects/sobatnira/batches.png": {sourceTop: 0, background: "#FEFDF9"},
 "/images/projects/panenin/home.png": {sourceTop: 42, background: "#FFFFFF"},
 "/images/projects/panenin/farmer.png": {sourceTop: 42, background: "#FFFFFF"},
 "/images/projects/recipematch/home.jpg": {sourceTop: 84, background: "#FFFFFF", time: "10:30"},
 "/images/projects/recipematch/profile.jpg": {sourceTop: 84, background: "#FFFFFF", time: "10:30"},
 "/images/projects/anabool/market.png": {sourceTop: 61, background: "#FFFFFF"},
 "/images/projects/anabool/product.png": {sourceTop: 42, sourceBottom: 95, background: "#FFFFFF"},
};
const statusHeight = 48;
const statusInk = "#04070B";

function PhoneStatusBar({width, unit, background, time = "19:30"}: {width: number; unit: number; background: string; time?: string}) {
 return <Group name="phone-system-status" scaleX={unit} scaleY={unit} listening={false}>
  <Rect width={width} height={statusHeight} fill={background}/>
  <Rect x={(width-98)/2} y={(statusHeight-23)/2} width={98} height={23} cornerRadius={12} fill={statusInk}/>
  <Text x={27} width={59} height={statusHeight} text={time} fontFamily="Arial" fontSize={14} fontStyle="bold" verticalAlign="middle" fill={statusInk}/>
  <Group x={width-87} y={statusHeight/2}>
   {[4, 7, 10, 13].map((height,index)=><Rect key={height} x={index*4} y={6-height} width={3} height={height} cornerRadius={1} fill={statusInk}/>)}
   <Path x={21} data="M0 -3Q8 -10 16 -3M3 -0.2Q8 -5 13 -0.2M5.5 2.5Q8 0 10.5 2.5" stroke={statusInk} strokeWidth={1.7} lineCap="round"/>
   <Circle x={29} y={5} radius={1} fill={statusInk}/>
   <Rect x={43} y={-5} width={21} height={10} cornerRadius={2.4} stroke={statusInk} strokeWidth={1.1}/>
   <Rect x={45} y={-3} width={17} height={6} cornerRadius={1} fill={statusInk}/>
   <Rect x={65.5} y={-1.7} width={1.5} height={3.4} cornerRadius={.6} fill={statusInk}/>
  </Group>
 </Group>;
}

// Keep the frame, rounded screen and camera island as paths all the way to export.
// Only the user's original screenshot is a bitmap; it is never flattened into the frame.
export function PhoneFrame({node,image}:{node:MockupNode;image:HTMLImageElement|null}){
 const aspect=Math.max(2,Math.min(2.16,node.height/node.width));
 const width=Math.min(node.width,node.height/aspect),height=Math.min(node.height,node.width*aspect),unit=width/370,bezel=10*unit,radius=42*unit;
 const screenWidth=width-bezel*2,screenHeight=height-bezel*2,screenRadius=radius-bezel;
 const status=statusBars[node.asset];
 const appTop=status?statusHeight*unit:0,appHeight=screenHeight-appTop;
 let x=0,y=appTop,drawWidth=screenWidth,drawHeight=appHeight,crop;
 if(image){
  const sourceTop=status?.sourceTop??0,sourceHeight=image.naturalHeight-sourceTop-(status?.sourceBottom??0);
  if(node.fit==="cover"){
   const scale=Math.max(screenWidth/image.naturalWidth,appHeight/sourceHeight),cropWidth=screenWidth/scale,cropHeight=appHeight/scale;
   crop={x:(image.naturalWidth-cropWidth)/2,y:sourceTop+(sourceHeight-cropHeight)*node.cropY/100,width:cropWidth,height:cropHeight};
  }else if(status){
   // Fit the complete app between the status bar and lower bezel, including its bottom navigation.
   crop={x:0,y:sourceTop,width:image.naturalWidth,height:sourceHeight};
  }else{
   const scale=Math.min(screenWidth/image.naturalWidth,screenHeight/image.naturalHeight);
   drawWidth=image.naturalWidth*scale;drawHeight=image.naturalHeight*scale;x=(screenWidth-drawWidth)/2;y=(screenHeight-drawHeight)/2;
  }
 }
 function clipScreen(context:Context){
  const w=screenWidth,h=screenHeight,r=screenRadius;
  context.beginPath();context.moveTo(r,0);context.lineTo(w-r,0);context.quadraticCurveTo(w,0,w,r);context.lineTo(w,h-r);context.quadraticCurveTo(w,h,w-r,h);context.lineTo(r,h);context.quadraticCurveTo(0,h,0,h-r);context.lineTo(0,r);context.quadraticCurveTo(0,0,r,0);context.closePath();
 }
 return <Group name="vector-phone-frame" x={(node.width-width)/2} y={(node.height-height)/2}>
  <Rect x={width-1.5*unit} y={height*.24} width={3.5*unit} height={48*unit} cornerRadius={1.7*unit} fill="#5C626D"/>
  <Rect x={-2*unit} y={height*.22} width={3.5*unit} height={28*unit} cornerRadius={1.7*unit} fill="#5C626D"/>
  <Rect width={width} height={height} cornerRadius={radius} fillLinearGradientStartPoint={{x:0,y:0}} fillLinearGradientEndPoint={{x:width,y:height*.3}} fillLinearGradientColorStops={[0,"#A2A8B1",.07,"#343B46",.48,"#101722",.94,"#606873",1,"#B1B7BF"]} stroke="#747C88" strokeWidth={.8*unit} shadowColor="#15212D" shadowBlur={20*unit} shadowOpacity={.18} shadowOffsetY={12*unit}/>
  <Rect x={2*unit} y={2*unit} width={width-4*unit} height={height-4*unit} cornerRadius={radius-2*unit} fill="#1C2330" stroke="#090D14" strokeWidth={1.5*unit}/>
  <Group x={bezel} y={bezel} clipFunc={clipScreen}>
   <Rect width={screenWidth} height={screenHeight} fill="#F1F5F8"/>
   {image?<CanvasImage name="original-phone-screenshot" image={image} x={x} y={y} width={drawWidth} height={drawHeight} crop={crop}/>:<Text text="MOCKUP" y={screenHeight/2-10*unit} width={screenWidth} align="center" fontFamily="Arial" fontSize={18*unit} fill="#7891A2"/>}
   {status&&<PhoneStatusBar width={screenWidth/unit} unit={unit} background={status.background} time={status.time}/>}
  </Group>
  {!status&&<Rect x={width/2-49*unit} y={bezel+10*unit} width={98*unit} height={23*unit} cornerRadius={12*unit} fill="#04070B"/>}
 </Group>;
}
