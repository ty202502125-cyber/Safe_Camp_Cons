const fs=require('fs');
const env=fs.readFileSync('.env','utf8');
const get=k=>{const m=env.match(new RegExp('^'+k+'=(.*)$','m')); return m?m[1].replace(/^"|"$/g,'').trim():'';};
const users=JSON.parse(fs.readFileSync(process.env.TEMP+'\\opencode\\user_hashes.json','utf8'));
(async()=>{
  // run from BACKEND so node resolves deps from BACKEND/node_modules
  const bcrypt=require('bcryptjs');
  const candidates=['Admin1234!','Student1234!','User1234!','Password123!','Wmsu1234!','Abdallah123!','Palluh123!','Palluh2025!','Tagayan123!','Ocampo123!','Pula123!','test1234','12345678','password',get('SUPER_ADMIN_PASSWORD')];
  for(const u of users){
    let found=null;
    for(const c of candidates){ if(!c) continue; try{ if(await bcrypt.compare(c,u.hash)) { found=c; break; } }catch(e){} }
    console.log(u.id+'|'+u.role+'|'+u.email+'|'+(found?('MATCH:'+found):'NO_MATCH'));
  }
})().catch(e=>{console.error(e.message); process.exit(1);});
