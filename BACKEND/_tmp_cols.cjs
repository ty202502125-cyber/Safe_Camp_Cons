const {Pool}=require('pg');
const fs=require('fs');
const env=fs.readFileSync('.env','utf8');
const get=k=>{const m=env.match(new RegExp('^'+k+'=(.*)$','m')); return m?m[1].replace(/^"|"$/g,'').trim():'';};
const pool=new Pool({host:get('DB_HOST')||'localhost',port:+(get('DB_PORT')||5432),database:get('DB_NAME')||'Campus_connect_db',user:get('DB_USER')||'postgres',password:get('DB_PASSWORD')});
(async()=>{
 const cols = await pool.query("select column_name from information_schema.columns where table_name='portal_users' order by ordinal_position");
 console.log(cols.rows.map(r=>r.column_name).join(','));
 await pool.end();
})().catch(e=>{console.error(e.message); process.exit(1);});
