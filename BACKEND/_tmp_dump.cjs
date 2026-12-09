const {Pool}=require('pg');
const fs=require('fs');
const env=fs.readFileSync('.env','utf8');
const get=k=>{const m=env.match(new RegExp('^'+k+'=(.*)$','m')); return m?m[1].replace(/^\"|\"$/g,'').trim():'';};
const pool=new Pool({host:get('DB_HOST')||'localhost',port:+(get('DB_PORT')||5432),database:get('DB_NAME')||'Campus_connect_db',user:get('DB_USER')||'postgres',password:get('DB_PASSWORD')});
(async()=>{
 const r=await pool.query("select collection, record_id, data from app_records order by collection, record_id");
 const g={};
 for(const row of r.rows){ (g[row.collection]??=[]).push(row.data); }
 fs.writeFileSync(process.env.TEMP+'\\opencode\\records.json', JSON.stringify(g));
 console.log('collections='+Object.keys(g).join(','));
 for(const [k,v] of Object.entries(g)) console.log(k+':'+v.length);
 await pool.end();
})().catch(e=>{console.error(e.message); process.exit(1);});
