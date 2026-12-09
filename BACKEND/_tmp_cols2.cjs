const {Pool}=require('pg');
const fs=require('fs');
const env=fs.readFileSync('.env','utf8');
const get=k=>{const m=env.match(new RegExp('^'+k+'=(.*)$','m')); return m?m[1].replace(/^\"|\"$/g,'').trim():'';};
const pool=new Pool({host:get('DB_HOST')||'localhost',port:+(get('DB_PORT')||5432),database:get('DB_NAME')||'Campus_connect_db',user:get('DB_USER')||'postgres',password:get('DB_PASSWORD')});
(async()=>{
 const cols = await pool.query("select table_name,column_name from information_schema.columns where table_name in ('activities','enrollments','attendance_submissions','organizations','academic_years') order by table_name,ordinal_position");
 const g={}; for(const r of cols.rows){ (g[r.table_name]??=[]).push(r.column_name); }
 console.log(JSON.stringify(g));
 await pool.end();
})().catch(e=>{console.error(e.message); process.exit(1);});
