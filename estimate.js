// Embed one locally typeset, high resolution A4 page. No uploaded material or external services.
function pdfPage(jpeg,width,height) {
  const te=new TextEncoder(), chunks=[], refs=[0];
  let size=0;
  function append(value){
    const chunk=typeof value==='string'?te.encode(value):value;
    chunks.push(chunk);size+=chunk.byteLength;
  }
  function obj(id,body,content) {
    refs[id]=size;append(id+' 0 obj\n<< '+body+' >>\n');
    if(content){append('stream\n');append(content);append('\nendstream\n')}
    append('endobj\n');
  }
  append('%PDF-1.4\n%âãÏÓ\n');
  obj(1,'/Type /Catalog /Pages 2 0 R');
  obj(2,'/Type /Pages /Kids [3 0 R] /Count 1');
  obj(3,'/Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /PageImage 4 0 R >> >> /Contents 5 0 R');
  obj(4,'/Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.byteLength,jpeg);
  const draw=te.encode('q 595 0 0 842 0 0 cm /PageImage Do Q');
  obj(5,'/Length '+draw.byteLength,draw);
  const offset=size;
  append('xref\n0 6\n0000000000 65535 f \n');
  for(const n of refs.slice(1))append(String(n).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}
// Build synchronously so the user's tap can open the system share sheet.
export function makeSheet({facts,rows,exclusions,note}){
 const page=document.createElement('canvas'),s=3;
 page.width=595*s;page.height=842*s;
 const c=page.getContext('2d',{alpha:false});
 if(!c)throw new Error('Canvas unavailable');
 c.scale(s,s);
 const brown='#29241f',gray='#59534c';
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function type(str,x,y,style='400 12.5px Manrope',color=brown,align='left'){
   c.font=style;c.fillStyle=color;c.textAlign=align;c.fillText(str,x,y);
 }
 function wrap(str,y){
   c.font='400 11.6px Manrope';let line='';
   for(const w of str.split(' ')){
     if(c.measureText(line+' '+w).width>503){type(line,44,y,c.font,gray);y+=17;line=''}
     line=(line+' '+w).trim();
   }
   type(line,44,y,c.font,gray);
 }
 box(0,0,595,842,'#fbfaf6');
 const mark=document.querySelector('.wordmark img');
 if(mark.complete&&mark.naturalWidth)c.drawImage(mark,44,33,102,31.2);
 else type('TEVRA',44,55,'400 27px CG');
 type('Санкт-Петербург',551,48,'400 11px Manrope',gray,'right');
 box(44,81,507,.65,'#aea496');
 type('Бюджет ремонта',44,138,'400 43px CG');
 type('ПАРАМЕТРЫ КВАРТИРЫ',44,183,'700 10.5px Manrope',gray);
 facts.forEach(([name,amount],i)=>{
   const y=218+i*28;
   type(name,44,y);type(amount,551,y,'700 12px Manrope',brown,'right');
   box(44,y+8,507,.45,'#d7cfc2');
 });
 type('ПРЕДВАРИТЕЛЬНАЯ СТОИМОСТЬ',44,442,'700 10.5px Manrope',gray);
 box(44,462,507,176,brown);
 box(64,550,467,.55,'#726960');
 rows.forEach(([name,cost,rate],i)=>{
   const y=506+i*88;
   type(name,64,y+5,'700 13.5px Manrope','#fff');
   type(cost,531,y-3,'400 34px CG','#fff','right');
   type(rate,531,y+23,'400 14px Manrope','#efd9be','right');
 });
 wrap(exclusions,686);wrap(note,733);
 box(44,781,507,.65,'#aea496');
 type('TEVRA   /   Архитектура жизни',44,805,'400 10.5px Manrope',gray);
 type('1 / 1',551,805,'400 10.5px Manrope',gray,'right');
 const {width,height}=page;
 const preview=page.toDataURL('image/jpeg',.95);
 page.width=page.height=1;
 if(!preview.startsWith('data:image/jpeg;base64,'))throw new Error('JPEG encoding failed');
 const raw=atob(preview.slice(preview.indexOf(',')+1)),jpeg=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)jpeg[i]=raw.charCodeAt(i);
 return {pdf:pdfPage(jpeg,width,height),preview};
}
