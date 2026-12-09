const {Pool}=require('pg');
const fs=require('fs');
const env=fs.readFileSync('.env','utf8');
const get=k=>{const m=env.match(new RegExp('^'+k+'=(.*)$','m')); return m?m[1].replace(/^"|"$/g,'').trim():'';};
const pool=new Pool({host:get('DB_HOST')||'localhost',port:+(get('DB_PORT')||5432),database:get('DB_NAME')||'Campus_connect_db',user:get('DB_USER')||'postgres',password:get('DB_PASSWORD')});
(async()=>{
 const u=await pool.query("select id,email,role,status,first,last,password_hash,must_change_password from portal_users order by id");
 const out=u.rows.map(r=>({id:r.id,email:r.email,role:r.role,status:r.status,first:r.first,last:r.last,mcp:r.must_change_password,hash:r.password_hash}));
 fs.writeFileSync(process.env.TEMP+'\\opencode\\user_hashes.json', JSON.stringify(out));
 for(const r of out) console.log(r.id+'|'+r.role+'|'+r.status+'|'+r.email+'|mcp='+r.mcp+'|'+(r.hash||'').slice(0,15));
 await pool.end();
})().catch(e=>{console.error(e.message); process.exit(1);});
