export default async (request) => {
 const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(request.method!=='POST')return reply(405,{error:{message:'Kaedah tidak dibenarkan.'}});
 const key=process.env.GEMINI_API_KEY;
 if(!key)return reply(503,{error:{message:'Pentadbir belum menetapkan sambungan AI.'}});
 try {
 const raw=await request.text(); if(raw.length>4500000)return reply(413,{error:{message:'Fail terlalu besar.'}});
 const b=JSON.parse(raw); const parts=b.contents?.[0]?.parts;
 if(!Array.isArray(parts)||!parts.length||parts.length>12||parts.some(p=>!(typeof p.text==='string'&&p.text.length<100000)&&!(['image/jpeg','image/png','image/webp','application/pdf'].includes(p.inlineData?.mimeType)&&typeof p.inlineData?.data==='string')))return reply(400,{error:{message:'Format permintaan tidak sah.'}});
 const model=process.env.GEMINI_MODEL||'gemini-2.5-flash';
 const config={temperature:0,maxOutputTokens:8192};
 if(b.generationConfig?.responseMimeType==='application/json'){config.responseMimeType='application/json';config.responseSchema={type:'OBJECT',required:['scores','feedback'],properties:{scores:{type:'ARRAY',minItems:6,maxItems:6,items:{type:'OBJECT',required:['score','evidence','reason','errors','improvement'],properties:{score:{type:'INTEGER'},evidence:{type:'STRING'},reason:{type:'STRING'},errors:{type:'STRING'},improvement:{type:'STRING'}}}},feedback:{type:'STRING'}}};}
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:parts.map(p=>typeof p.text==='string'?{text:p.text}:{inlineData:{mimeType:p.inlineData.mimeType,data:p.inlineData.data}})}],generationConfig:config}),signal:AbortSignal.timeout(25000)});
 if(!r.ok)return reply(r.status,{error:{message:'Sambungan Gemini gagal. Hubungi pentadbir jika berulang.'}});
 return reply(200,await r.json());
 }catch(e){return reply(502,{error:{message:'Permintaan AI gagal atau tamat masa.'}});}
};
